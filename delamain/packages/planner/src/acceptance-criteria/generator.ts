import { AcceptanceCriteriaGenerator, Task, PlanningContext, LLMClient } from '../types';
import { ACCEPTANCE_CRITERIA_PROMPT } from '../prompts/acceptance-criteria.prompt';

export class DefaultAcceptanceCriteriaGenerator implements AcceptanceCriteriaGenerator {
  constructor(private llmClient: LLMClient) {}

  async generate(task: Task, context: PlanningContext): Promise<string[]> {
    let prompt = ACCEPTANCE_CRITERIA_PROMPT
      .replace('{{title}}', task.title)
      .replace('{{objective}}', task.objective)
      .replace('{{description}}', task.description)
      .replace('{{context}}', context.context);

    const schema = {
      type: 'object',
      properties: {
        criteria: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['criteria']
    };

    const result = await this.llmClient.generateJSON<{ criteria: string[] }>(prompt, schema);
    return result.criteria;
  }
}
