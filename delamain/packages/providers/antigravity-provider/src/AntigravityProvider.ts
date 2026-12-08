import { AIProvider, AgentContext, Task, TaskResult } from '@delamain/core';
import { spawn } from 'child_process';

export class AntigravityProvider implements AIProvider {
  name = 'AntigravityCLI';
  private status: 'idle' | 'running' | 'error' = 'idle';

  async execute(prompt: string, context?: Record<string, any>, onChunk?: (chunk: string) => void): Promise<string> {
    this.status = 'running';
    return new Promise((resolve, reject) => {
      // Using spawn to stream output directly to avoid shell escaping issues (DEP0190)
      const child = spawn('agy', ['--print', prompt]);
      
      let fullOutput = '';
      
      child.stdout.on('data', (data) => {
        const chunk = data.toString();
        fullOutput += chunk;
        if (onChunk) onChunk(chunk);
      });

      child.stderr.on('data', (data) => {
        const chunk = data.toString();
        if (onChunk) onChunk(chunk); // Treat stderr as part of the output log for visual purposes
      });

      child.on('close', (code) => {
        this.status = 'idle';
        if (code !== 0) {
          reject(new Error(`Antigravity CLI exited with code ${code}`));
        } else {
          resolve(fullOutput.trim());
        }
      });
      
      child.on('error', (err) => {
        this.status = 'error';
        reject(new Error(`Failed to spawn agy: ${err.message}`));
      });
    });
  }

  async newSession(projectId: string): Promise<string> {
    return `agy-session-${projectId}-${Date.now()}`;
  }

  async closeSession(sessionId: string): Promise<void> {}
  async uploadContext(sessionId: string, contextData: string): Promise<void> {}

  async executeTask(task: Task, context: AgentContext, onChunk?: (chunk: string) => void): Promise<TaskResult> {
    const prompt = `Task ID: ${task.id}\nDescription: ${task.description}`;
    const output = await this.execute(prompt, undefined, onChunk);
    return {
      success: true,
      output,
      tokensUsed: 0
    };
  }

  async getStatus(sessionId: string): Promise<'idle' | 'running' | 'error'> {
    return this.status;
  }

  async cancel(sessionId: string): Promise<void> {
    this.status = 'idle';
  }
}
