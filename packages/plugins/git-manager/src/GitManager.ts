import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// All git calls pass arguments as an array (no shell), so task names, commit
// messages, and branch names can never be interpreted as shell syntax.
export class GitManager {
  async commit(projectPath: string, message: string): Promise<void> {
    await execFileAsync('git', ['add', '.'], { cwd: projectPath });
    await execFileAsync('git', ['commit', '-m', message], { cwd: projectPath });
  }

  async createBranch(projectPath: string, branchName: string): Promise<void> {
    await execFileAsync('git', ['checkout', '-b', branchName], { cwd: projectPath });
  }

  async rollback(projectPath: string): Promise<void> {
    await execFileAsync('git', ['reset', '--hard', 'HEAD'], { cwd: projectPath });
  }
}
