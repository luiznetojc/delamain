import { AgentContext, Task } from '../../domain/models/index.js';
import { Agent } from '../../domain/interfaces/Agent.js';
import * as yaml from 'yaml';
import { EventBus } from '../../domain/interfaces/EventBus.js';
import * as crypto from 'crypto';

export class WorkflowEngine {
  constructor(
    private agents: Map<string, any>, // should be Map<string, Agent>
    private eventBus: EventBus
  ) {}

  async executeWorkflow(yamlContent: string, context: AgentContext, initialTask: Task): Promise<void> {
    const parsed = yaml.parse(yamlContent);
    const steps: string[] = parsed.workflow || parsed;

    if (!Array.isArray(steps)) {
      throw new Error('Invalid workflow format. Expected an array of agent names.');
    }

    let currentTask = initialTask;

    await this.eventBus.publish({
      id: crypto.randomUUID(),
      type: 'WorkflowStarted',
      timestamp: new Date(),
      payload: { projectId: context.projectId, steps }
    });

    for (const step of steps) {
      const agent = this.agents.get(step);
      if (!agent) {
        throw new Error(`Agent ${step} not found`);
      }

      await this.eventBus.publish({
        id: crypto.randomUUID(),
        type: 'AgentStarted',
        timestamp: new Date(),
        payload: { agent: step, taskId: currentTask.id }
      });

      const result = await agent.execute(currentTask, context);

      await this.eventBus.publish({
        id: crypto.randomUUID(),
        type: 'AgentFinished',
        timestamp: new Date(),
        payload: { agent: step, taskId: currentTask.id, result }
      });

      if (!result.success) {
        await this.eventBus.publish({
          id: crypto.randomUUID(),
          type: 'WorkflowFailed',
          timestamp: new Date(),
          payload: { error: result.error, step }
        });
        return;
      }

      // Output from previous step can become input for the next if needed
      // Currently, it just passes the same task along, but we can update its description or result.
      currentTask = {
        ...currentTask,
        result: result.output,
      };
    }

    await this.eventBus.publish({
      id: crypto.randomUUID(),
      type: 'WorkflowFinished',
      timestamp: new Date(),
      payload: { projectId: context.projectId, finalTask: currentTask }
    });
  }
}
