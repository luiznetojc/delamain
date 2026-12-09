import { AgentContext } from '../../domain/models/index.js';
import { MemoryManager } from '../memory/MemoryManager.js';

export class ContextBuilder {
  constructor(private memoryManager: MemoryManager) {}

  async buildContext(projectId: string, taskId: string, relevantFiles: string[] = []): Promise<AgentContext> {
    const decisions = await this.memoryManager.loadMemory(projectId, 'decisions.md');
    const architecture = await this.memoryManager.loadMemory(projectId, 'architecture.md');

    // Here we can limit the size of decisions and architecture to prevent token overflow.
    // For now, we return them raw.
    return {
      projectId,
      taskId,
      projectPath: `/workspace/${projectId}`, // abstract representation
      relevantFiles,
      recentDecisions: decisions,
      architecture: architecture
    };
  }
}
