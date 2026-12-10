import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createInitCommand } from '../packages/cli/src/commands/init';
import { ConfigResolver } from '../packages/config/src/resolver';

describe('dlm-flow init', () => {
  let tmp: string;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dlm-flow-init-'));
    vi.spyOn(process, 'cwd').mockReturnValue(tmp);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('writes a config.yaml that ConfigResolver parses into separate keys', async () => {
    await createInitCommand().parseAsync([], { from: 'user' });

    const configPath = path.join(tmp, '.ai-platform', 'config.yaml');
    expect(fs.readFileSync(configPath, 'utf8')).not.toContain('\\n');
    expect(ConfigResolver.loadConfig(configPath)).toEqual({ provider: 'antigravity', version: 1.0 });
    for (const dir of ['backlog', 'running', 'done', 'failed', 'review']) {
      expect(fs.existsSync(path.join(tmp, '.ai-platform', dir))).toBe(true);
    }
  }, 10_000);
});
