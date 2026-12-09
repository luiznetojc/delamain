import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class GitManager {
  async commit(projectPath: string, message: string): Promise<void> {
    await execAsync(`git add . && git commit -m "${message}"`, { cwd: projectPath });
  }

  async createBranch(projectPath: string, branchName: string): Promise<void> {
    await execAsync(`git checkout -b ${branchName}`, { cwd: projectPath });
  }

  async rollback(projectPath: string): Promise<void> {
    await execAsync('git reset --hard HEAD', { cwd: projectPath });
  }
}
