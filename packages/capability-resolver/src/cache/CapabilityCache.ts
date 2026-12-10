import { CapabilityPlan, Task, EnvironmentContext, ProjectContext } from '../types';
import * as crypto from 'crypto';

export class CapabilityCache {
  private cache = new Map<string, CapabilityPlan>();

  public get(task: Task, env: EnvironmentContext, project: ProjectContext): CapabilityPlan | undefined {
    const key = this.generateKey(task, env, project);
    return this.cache.get(key);
  }

  public set(task: Task, env: EnvironmentContext, project: ProjectContext, plan: CapabilityPlan): void {
    const key = this.generateKey(task, env, project);
    this.cache.set(key, plan);
  }

  public invalidate(task: Task): void {
    // Basic invalidation: remove any cache entries that start with the task id.
    // In a real robust system, we would map taskId -> cache keys.
    for (const key of this.cache.keys()) {
      if (key.startsWith(task.id)) {
        this.cache.delete(key);
      }
    }
  }

  public clear(): void {
    this.cache.clear();
  }

  private generateKey(task: Task, env: EnvironmentContext, project: ProjectContext): string {
    const payload = JSON.stringify({
      taskId: task.id,
      taskHash: crypto.createHash('sha256').update(JSON.stringify(task)).digest('hex'),
      envHash: crypto.createHash('sha256').update(JSON.stringify(env)).digest('hex'),
      projectHash: crypto.createHash('sha256').update(JSON.stringify(project)).digest('hex')
    });
    return `${task.id}_${crypto.createHash('sha256').update(payload).digest('hex')}`;
  }
}
