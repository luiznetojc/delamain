import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { StateManager } from '../packages/runner/src/StateManager';
import { TaskRunner, TaskValidationError } from '../packages/runner/src/TaskRunner';
import { Validator, detectPackageManager } from '../packages/plugins/validator/src/Validator';

function writePackageJson(dir: string, scripts: Record<string, string>) {
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'fixture', private: true, scripts }));
}

const pass = 'node -e "process.exit(0)"';
const fail = 'node -e "console.error(\'boom\'); process.exit(1)"';

describe('Validator (project quality gate)', () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dlm-validator-')); });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('skips when there is no package.json or no known scripts', async () => {
    expect(await new Validator().runValidation(dir)).toMatchObject({ success: true, skipped: true });
    writePackageJson(dir, { start: pass });
    expect(await new Validator().runValidation(dir)).toMatchObject({ success: true, skipped: true });
  });

  it('runs only the scripts the project defines, in gate order', async () => {
    writePackageJson(dir, { build: pass, test: pass });
    const result = await new Validator().runValidation(dir);
    expect(result).toMatchObject({ success: true, skipped: false });
    expect(result.steps.map((s) => s.script)).toEqual(['test', 'build']);
  }, 30_000);

  it('stops at the first failing script and reports it', async () => {
    writePackageJson(dir, { lint: pass, test: fail, build: pass });
    const result = await new Validator().runValidation(dir);
    expect(result.success).toBe(false);
    expect(result.error).toBe("'npm run test' failed");
    expect(result.steps.map((s) => s.script)).toEqual(['lint', 'test']);
    expect(result.output).toContain('boom');
  }, 30_000);

  it('detects the package manager from the lockfile', () => {
    expect(detectPackageManager(dir)).toBe('npm');
    fs.writeFileSync(path.join(dir, 'pnpm-lock.yaml'), '');
    expect(detectPackageManager(dir)).toBe('pnpm');
  });
});

describe('TaskRunner quality gate', () => {
  let dir: string;
  let commits: string[];
  const fakeProvider = {
    execute: async () => {
      fs.writeFileSync(path.join(dir, 'generated.ts'), 'export const x = 1;\n');
      return 'done';
    },
  };
  const fakeGit = { commit: async (_root: string, message: string) => { commits.push(message); } };

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dlm-runner-'));
    commits = [];
    await new StateManager(dir).createTask('backlog', 'TASK-001.md', '# Task 1');
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  const runner = () => new TaskRunner({ workspaceRoot: dir, provider: fakeProvider, gitManager: fakeGit });

  it('quarantines the task and does not commit when validation fails', async () => {
    writePackageJson(dir, { test: fail });

    const error = await runner().runNext(() => {}).catch((e) => e);

    expect(error).toBeInstanceOf(TaskValidationError);
    expect(commits).toEqual([]);
    expect(fs.existsSync(path.join(dir, '.ai-platform', 'failed', 'TASK-001.md'))).toBe(true);
    expect(fs.existsSync(path.join(dir, '.ai-platform', 'done', 'TASK-001.md'))).toBe(false);
    // The agent's work is kept for review, not rolled back.
    expect(fs.existsSync(path.join(dir, 'generated.ts'))).toBe(true);
    const log = fs.readFileSync(path.join(dir, '.ai-platform', 'logs', 'TASK-001.validation.log'), 'utf8');
    expect(log).toContain('result: FAIL');
    expect(log).toContain('boom');
  }, 30_000);

  it('marks the task done and commits when validation passes', async () => {
    writePackageJson(dir, { test: pass });

    expect(await runner().runNext(() => {})).toBe(true);

    expect(commits).toHaveLength(1);
    expect(commits[0]).toContain('TASK-001.md');
    expect(fs.existsSync(path.join(dir, '.ai-platform', 'done', 'TASK-001.md'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, '.ai-platform', 'logs', 'TASK-001.validation.log'), 'utf8')).toContain('result: PASS');
  }, 30_000);

  it('still completes tasks in projects without validation scripts', async () => {
    expect(await runner().runNext(() => {})).toBe(true);
    expect(commits).toHaveLength(1);
    expect(fs.readFileSync(path.join(dir, '.ai-platform', 'logs', 'TASK-001.validation.log'), 'utf8')).toContain('result: SKIPPED');
  });
});
