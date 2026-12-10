import * as fs from 'fs';
import * as path from 'path';
import os from 'os';
import * as yaml from 'yaml';

export interface DelamainConfig {
  provider?: string;
  version?: string;
  [key: string]: any;
}

export class ConfigResolver {
  static getGlobalConfigPath(): string {
    return path.join(os.homedir(), '.delamain', 'config.yaml');
  }

  static getLocalConfigPath(): string {
    return path.join(process.cwd(), '.ai-platform', 'config.yaml');
  }

  static loadConfig(configPath: string): DelamainConfig {
    if (!fs.existsSync(configPath)) {
      return {};
    }
    const content = fs.readFileSync(configPath, 'utf8');
    try {
      return yaml.parse(content) || {};
    } catch (e) {
      console.warn(`Failed to parse config at ${configPath}`);
      return {};
    }
  }

  static resolve(): DelamainConfig {
    const globalConfig = this.loadConfig(this.getGlobalConfigPath());
    const localConfig = this.loadConfig(this.getLocalConfigPath());
    
    // Local overrides global
    return { ...globalConfig, ...localConfig };
  }
}
