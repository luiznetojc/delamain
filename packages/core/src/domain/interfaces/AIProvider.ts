import { AgentContext, Task, TaskResult } from '../models/index.js';

export interface AIProvider {
  name: string;
  
  execute(prompt: string, context?: Record<string, any>): Promise<string>;
  newSession(projectId: string): Promise<string>;
  closeSession(sessionId: string): Promise<void>;
  uploadContext(sessionId: string, contextData: string): Promise<void>;
  executeTask(task: Task, context: AgentContext, onChunk?: (chunk: string) => void): Promise<TaskResult>;
  getStatus(sessionId: string): Promise<'idle' | 'running' | 'error'>;
  cancel(sessionId: string): Promise<void>;
}
