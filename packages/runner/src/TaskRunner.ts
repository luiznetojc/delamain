import { StateManager } from './StateManager';
import { AntigravityProvider } from '@delamain/antigravity-provider';
import { createCapabilityResolver } from '@delamain/capability-resolver';
import { GitManager } from '@delamain/git-manager';
import { Validator, ValidationResult } from '@delamain/validator';
import fs from 'fs';
import path from 'path';

export interface TaskRunnerConfig {
  workspaceRoot: string;
  /** Collaborators are injectable for tests; defaults are the real implementations. */
  provider?: Pick<AntigravityProvider, 'execute'>;
  validator?: Pick<Validator, 'runValidation'>;
  gitManager?: Pick<GitManager, 'commit'>;
}

/** Thrown when the project's quality gate fails after a task was executed. */
export class TaskValidationError extends Error {
  constructor(public readonly task: string, public readonly result: ValidationResult, public readonly logPath: string) {
    super(`Validation failed for ${task}: ${result.error ?? 'quality gate failed'}. Changes were left uncommitted for review; see ${logPath}`);
    this.name = 'TaskValidationError';
  }
}

export class TaskRunner {
  private stateManager: StateManager;
  private provider: Pick<AntigravityProvider, 'execute'>;
  private validator: Pick<Validator, 'runValidation'>;
  private gitManager: Pick<GitManager, 'commit'>;

  constructor(private config: TaskRunnerConfig) {
    this.stateManager = new StateManager(config.workspaceRoot);
    this.provider = config.provider ?? new AntigravityProvider();
    this.validator = config.validator ?? new Validator();
    this.gitManager = config.gitManager ?? new GitManager();
  }

  async runNext(onChunk?: (chunk: string) => void): Promise<boolean> {
    const nextTask = await this.stateManager.getNextTask();
    
    if (!nextTask) {
      return false; // No more tasks
    }

    try {
      await this.stateManager.moveTask(nextTask, 'backlog', 'running');
      const taskContent = await this.stateManager.readTask(nextTask, 'running');
      
      const resolver = createCapabilityResolver();
      
      if (!onChunk) {
        console.log(`\nAnalyzing task ${nextTask} with the Capability Resolver...`);
      }
      
      // We create a dummy Task object to satisfy the resolver interface
      const taskObj = {
        id: nextTask,
        title: nextTask,
        objective: 'Execute task',
        description: taskContent,
        acceptanceCriteria: [],
        dependencies: [],
        priority: 'Média' as const,
        complexity: 'Média' as const,
        estimate: '1 hora',
        workflow: 'default',
        agent: 'base-agent',
        provider: 'antigravity',
        affectedFiles: [],
        tags: [],
        type: 'feature'
      };

      const plan = await resolver.resolve(taskObj, this.config.workspaceRoot);
      
      if (!onChunk) {
        console.log(`Resolved plan: Agent=${plan.task.agent}, Skills=[${plan.skills.join(', ')}], MCPs=[${plan.mcps.join(', ')}]`);
        console.log(`Starting resolution with Antigravity CLI...`);
      }
      
      await this.provider.execute(taskContent, undefined, onChunk);

      // Quality gate: the project's own lint/typecheck/test/build must pass before
      // the task is marked done and committed. On failure the working tree is left
      // as-is (no rollback) so the change can be reviewed or fixed.
      const log = (msg: string) => (onChunk ? onChunk(`\n${msg}\n`) : console.log(msg));
      log(`Validating ${nextTask}...`);
      const validation = await this.validator.runValidation(this.config.workspaceRoot);
      const logPath = this.writeValidationLog(nextTask, validation);
      if (!validation.success) {
        throw new TaskValidationError(nextTask, validation, logPath);
      }
      log(
        validation.skipped
          ? `Validation skipped for ${nextTask}: ${validation.output}`
          : `Validation passed for ${nextTask} (${validation.steps.map((s) => s.script).join(', ')}).`
      );

      // Move to done
      await this.stateManager.moveTask(nextTask, 'running', 'done');
      
      // Plugin: Auto-commit
      try {
        await this.gitManager.commit(this.config.workspaceRoot, `chore: finish task ${nextTask}\n\nPlan: ${plan.justification}`);
        if (!onChunk) console.log(`Git auto-commit created for task ${nextTask}.`);
      } catch (gitErr) {
        // ignore if not a git repo or no changes
      }
      
      return true;
    } catch (error) {
      console.error(`Task ${nextTask} failed:`, error);
      try {
        await this.stateManager.moveTask(nextTask, 'running', 'failed');
      } catch (e) {
      }
      throw error;
    }
  }

  private writeValidationLog(task: string, result: ValidationResult): string {
    const logsDir = path.join(this.config.workspaceRoot, '.ai-platform', 'logs');
    fs.mkdirSync(logsDir, { recursive: true });
    const logPath = path.join(logsDir, `${task.replace(/\.md$/, '')}.validation.log`);
    const header = `task: ${task}\nresult: ${result.skipped ? 'SKIPPED' : result.success ? 'PASS' : 'FAIL'}\n${result.error ? `error: ${result.error}\n` : ''}\n`;
    fs.writeFileSync(logPath, header + result.output + '\n');
    return logPath;
  }

  async runAll(): Promise<void> {
    let hasMoreTasks = true;
    while (hasMoreTasks) {
      hasMoreTasks = await this.runNext();
    }
  }
}
