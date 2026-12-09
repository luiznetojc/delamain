import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

/** Quality-gate scripts, run in this order when the project's package.json defines them. */
export const VALIDATION_SCRIPTS = ['lint', 'typecheck', 'test', 'build'] as const;

export type PackageManager = 'pnpm' | 'yarn' | 'npm';

export interface ValidationStep {
  script: string;
  command: string;
  success: boolean;
  output: string;
}

export interface ValidationResult {
  /** True when every step passed, or when there was nothing to run. */
  success: boolean;
  /** True when the project has no package.json or defines none of VALIDATION_SCRIPTS. */
  skipped: boolean;
  steps: ValidationStep[];
  /** Combined, human-readable log of all steps. */
  output: string;
  error?: string;
}

export function detectPackageManager(projectPath: string): PackageManager {
  if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) return 'yarn';
  return 'npm';
}

export class Validator {
  constructor(private readonly timeoutMs = 10 * 60 * 1000) {}

  /**
   * Runs the project's own lint/typecheck/test/build scripts (only those it defines),
   * stopping at the first failure. Commands are spawned without a shell.
   */
  async runValidation(projectPath: string): Promise<ValidationResult> {
    const pkgPath = path.join(projectPath, 'package.json');
    if (!fs.existsSync(pkgPath)) {
      return { success: true, skipped: true, steps: [], output: 'No package.json found; validation skipped.' };
    }

    let scripts: Record<string, string>;
    try {
      scripts = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).scripts ?? {};
    } catch (error: any) {
      return {
        success: false,
        skipped: false,
        steps: [],
        output: '',
        error: `Could not parse package.json: ${error.message}`,
      };
    }

    const toRun = VALIDATION_SCRIPTS.filter((name) => typeof scripts[name] === 'string');
    if (toRun.length === 0) {
      return {
        success: true,
        skipped: true,
        steps: [],
        output: `package.json defines none of: ${VALIDATION_SCRIPTS.join(', ')}; validation skipped.`,
      };
    }

    const pm = detectPackageManager(projectPath);
    const steps: ValidationStep[] = [];
    for (const script of toRun) {
      const command = `${pm} run ${script}`;
      try {
        const { stdout, stderr } = await execFileAsync(pm, ['run', script], {
          cwd: projectPath,
          timeout: this.timeoutMs,
          maxBuffer: 16 * 1024 * 1024,
        });
        steps.push({ script, command, success: true, output: `${stdout}${stderr}` });
      } catch (error: any) {
        const output = `${error.stdout ?? ''}${error.stderr ?? ''}` || error.message;
        steps.push({ script, command, success: false, output });
        return {
          success: false,
          skipped: false,
          steps,
          output: formatSteps(steps),
          error: `'${command}' failed`,
        };
      }
    }

    return { success: true, skipped: false, steps, output: formatSteps(steps) };
  }
}

function formatSteps(steps: ValidationStep[]): string {
  return steps
    .map((s) => `$ ${s.command}  [${s.success ? 'PASS' : 'FAIL'}]\n${s.output.trimEnd()}`)
    .join('\n\n');
}
