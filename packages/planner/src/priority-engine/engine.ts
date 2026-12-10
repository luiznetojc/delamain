import { PriorityEngine, Task, LLMClient, Priority } from '../types';
import { PRIORITY_ENGINE_PROMPT } from '../prompts/priority-engine.prompt';

export class DefaultPriorityEngine implements PriorityEngine {
  constructor(private llmClient: LLMClient) {}

  async assignPriorities(tasks: Task[]): Promise<Task[]> {
    const tasksJson = JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, dependencies: t.dependencies })), null, 2);
    
    let prompt = PRIORITY_ENGINE_PROMPT.replace('{{tasks}}', tasksJson);

    const schema = {
      type: 'object',
      properties: {
        priorities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              taskId: { type: 'string' },
              priority: { type: 'string', enum: ['Muito Alta', 'Alta', 'Média', 'Baixa'] },
              justification: { type: 'string' }
            },
            required: ['taskId', 'priority', 'justification']
          }
        }
      },
      required: ['priorities']
    };

    const result = await this.llmClient.generateJSON<{ priorities: { taskId: string, priority: Priority, justification: string }[] }>(prompt, schema);
    
    // Apply priorities
    const taskMap = new Map(tasks.map(t => [t.id, t]));
    for (const p of result.priorities) {
      const task = taskMap.get(p.taskId);
      if (task) {
        task.priority = p.priority;
        task.priorityJustification = p.justification;
      }
    }

    return tasks;
  }
}
