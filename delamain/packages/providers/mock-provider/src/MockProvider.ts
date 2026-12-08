import { AIProvider, AgentContext, Task, TaskResult } from '@prompt-mestre/core';

export class MockProvider implements AIProvider {
  name = 'MockProvider';
  private status: 'idle' | 'running' | 'error' = 'idle';

  async execute(prompt: string, context?: Record<string, any>): Promise<string> {
    return `Mock result for prompt: ${prompt.substring(0, 50)}...`;
  }

  async newSession(projectId: string): Promise<string> {
    return `session-${projectId}-${Date.now()}`;
  }

  async closeSession(sessionId: string): Promise<void> {
    // closed
  }

  async uploadContext(sessionId: string, contextData: string): Promise<void> {
    // uploaded
  }

  async executeTask(task: Task, context: AgentContext): Promise<TaskResult> {
    this.status = 'running';
    // Simulate delay
    await new Promise((res) => setTimeout(res, 500));
    this.status = 'idle';
    
    return {
      success: true,
      output: `Mock executed task ${task.id} for project ${context.projectId}`,
      tokensUsed: 42,
    };
  }

  async getStatus(sessionId: string): Promise<'idle' | 'running' | 'error'> {
    return this.status;
  }

  async cancel(sessionId: string): Promise<void> {
    this.status = 'idle';
  }
}
