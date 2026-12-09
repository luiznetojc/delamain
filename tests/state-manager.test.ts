import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { StateManager } from '../packages/runner/src/StateManager';

describe('StateManager (Task Lifecycle & Failure Quarantine)', () => {
  let tmpDir: string;
  let stateManager: StateManager;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'delamain-state-'));
    stateManager = new StateManager(tmpDir);
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('transitions tasks deterministically from backlog -> running -> done', async () => {
    await stateManager.createTask('backlog', 'TASK-002.md', '# Task 2');
    await stateManager.createTask('backlog', 'TASK-001.md', '# Task 1');

    const next = await stateManager.getNextTask();
    expect(next).toBe('TASK-001.md');

    await stateManager.moveTask('TASK-001.md', 'backlog', 'running');
    expect(await stateManager.readTask('TASK-001.md', 'running')).toBe('# Task 1');

    await stateManager.moveTask('TASK-001.md', 'running', 'done');
    expect(await stateManager.readTask('TASK-001.md', 'done')).toBe('# Task 1');
    expect(await stateManager.getNextTask()).toBe('TASK-002.md');
  });

  it('quarantines failed tasks and allows moving them to review for remediation', async () => {
    await stateManager.createTask('backlog', 'TASK-FAIL.md', '# Failing task');
    await stateManager.moveTask('TASK-FAIL.md', 'backlog', 'running');
    await stateManager.moveTask('TASK-FAIL.md', 'running', 'failed');
    expect(await stateManager.readTask('TASK-FAIL.md', 'failed')).toBe('# Failing task');

    await stateManager.moveTask('TASK-FAIL.md', 'failed', 'review');
    expect(await stateManager.readTask('TASK-FAIL.md', 'review')).toBe('# Failing task');
  });
});
