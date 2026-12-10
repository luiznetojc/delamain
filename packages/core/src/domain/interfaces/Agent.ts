import { AgentContext, Task, TaskResult } from '../models/index.js';

export interface Agent {
  name: string;
  role: string;
  objective: string;
  
  execute(task: Task, context: AgentContext): Promise<TaskResult>;
}
