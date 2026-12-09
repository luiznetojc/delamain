import { StateManager } from './StateManager';
import { AntigravityProvider } from '@delamain/antigravity-provider';
import { createCapabilityResolver } from '@delamain/capability-resolver';
import { GitManager } from '@delamain/git-manager';
import fs from 'fs';

export interface TaskRunnerConfig {
  workspaceRoot: string;
}

export class TaskRunner {
  private stateManager: StateManager;
  private provider: AntigravityProvider;
  private gitManager: GitManager;

  constructor(private config: TaskRunnerConfig) {
    this.stateManager = new StateManager(config.workspaceRoot);
    this.provider = new AntigravityProvider();
    this.gitManager = new GitManager();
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
        console.log(`\nAnalisando task ${nextTask} com Capability Resolver...`);
      }
      
      // We create a dummy Task object to satisfy the resolver interface
      const taskObj = {
        id: nextTask,
        title: nextTask,
        objective: 'Executar tarefa',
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
        console.log(`Plan resolvido: Agent=${plan.task.agent}, Skills=[${plan.skills.join(', ')}], MCPs=[${plan.mcps.join(', ')}]`);
        console.log(`Starting resolution with Antigravity CLI...`);
      }
      
      await this.provider.execute(taskContent, undefined, onChunk);
      
      // Move to done
      await this.stateManager.moveTask(nextTask, 'running', 'done');
      
      // Plugin: Auto-commit
      try {
        await this.gitManager.commit(this.config.workspaceRoot, `chore: finish task ${nextTask}\n\nPlan: ${plan.justification}`);
        if (!onChunk) console.log(`Git auto-commit executado para a task ${nextTask}.`);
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

  async runAll(): Promise<void> {
    let hasMoreTasks = true;
    while (hasMoreTasks) {
      hasMoreTasks = await this.runNext();
    }
  }
}
