import { describe, it, expect, vi } from 'vitest';
import { ConfigResolver } from '../src/resolver';
import * as fs from 'fs';

vi.mock('fs');

describe('ConfigResolver', () => {
  it('should resolve local and global configs, with local overriding global', () => {
    vi.spyOn(ConfigResolver, 'getGlobalConfigPath').mockReturnValue('/global/config.yaml');
    vi.spyOn(ConfigResolver, 'getLocalConfigPath').mockReturnValue('/local/config.yaml');

    vi.spyOn(fs, 'existsSync').mockImplementation((path) => true);
    vi.spyOn(fs, 'readFileSync').mockImplementation((path: any) => {
      if (path === '/global/config.yaml') return 'provider: globalProvider\\nversion: 1.0';
      if (path === '/local/config.yaml') return 'provider: localProvider\\n';
      return '';
    });

    const config = ConfigResolver.resolve();
    expect(config.provider).toBe('localProvider');
    expect(config.version).toBe(1.0);
  });
});
