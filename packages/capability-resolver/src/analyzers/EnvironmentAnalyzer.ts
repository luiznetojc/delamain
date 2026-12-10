import * as os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';
import { EnvironmentContext } from '../types';
import { CapabilityRegistry } from '../registry/CapabilityRegistry';

const execAsync = promisify(exec);

export class EnvironmentAnalyzer {
  constructor(private registry: CapabilityRegistry) {}

  public async analyze(): Promise<EnvironmentContext> {
    const context: EnvironmentContext = {
      os: os.platform(),
      nodeVersion: process.version,
      hasDocker: false,
      hasGit: false,
      installedTools: [],
      availableMCPs: this.registry.getAllMCPs().map(mcp => mcp.name),
      installedSkills: this.registry.getAllSkills().map(skill => skill.name)
    };

    context.hasDocker = await this.checkCommand('docker --version');
    if (context.hasDocker) context.installedTools.push('docker');

    context.hasGit = await this.checkCommand('git --version');
    if (context.hasGit) context.installedTools.push('git');

    // Add other environment checks as needed
    // e.g. python, pnpm, yarn, etc.

    return context;
  }

  private async checkCommand(command: string): Promise<boolean> {
    try {
      await execAsync(command);
      return true;
    } catch {
      return false;
    }
  }
}
