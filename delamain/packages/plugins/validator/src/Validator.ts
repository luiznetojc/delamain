import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class Validator {
  async runValidation(projectPath: string): Promise<{ success: boolean; output: string; error?: string }> {
    try {
      const { stdout, stderr } = await execAsync('pnpm run lint && pnpm run test && pnpm run build', {
        cwd: projectPath
      });
      return { success: true, output: stdout + '\n' + stderr };
    } catch (error: any) {
      return {
        success: false,
        output: error.stdout,
        error: error.stderr || error.message
      };
    }
  }
}
