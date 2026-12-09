import { TaskGenerator, Task, Epic, PlanningContext, FeatureAnalysisResult, LLMClient } from '../types';
import { TASK_GENERATOR_PROMPT } from '../prompts/task-generator.prompt';

export class DefaultTaskGenerator implements TaskGenerator {
  constructor(private llmClient: LLMClient) {}

  async generate(epic: Epic, context: PlanningContext, analysis: FeatureAnalysisResult): Promise<Task[]> {
    let prompt = TASK_GENERATOR_PROMPT
      .replace('{{epicTitle}}', epic.title)
      .replace('{{epicFeatures}}', epic.features.join(', '))
      .replace('{{title}}', context.title)
      .replace('{{objective}}', context.objective)
      .replace('{{domain}}', analysis.domain)
      .replace('{{technologies}}', analysis.technologies.join(', '))
      .replace('{{availableAgents}}', context.availableAgents?.join(', ') || 'BackendAgent, FrontendAgent, DBAgent, DevOpsAgent, QA_Agent')
      .replace('{{availableProviders}}', context.availableProviders?.join(', ') || 'openai, anthropic, google, local');

    const schema = {
      type: 'object',
      properties: {
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              objective: { type: 'string' },
              description: { type: 'string' },
              complexity: { type: 'string', enum: ['Alta', 'Média', 'Baixa'] },
              estimate: { type: 'string' },
              workflow: { type: 'string' },
              agent: { type: 'string' },
              provider: { type: 'string' },
              affectedFiles: { type: 'array', items: { type: 'string' } },
              observations: { type: 'string' },
              checklist: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'objective', 'description', 'complexity', 'estimate', 'workflow', 'agent', 'provider', 'affectedFiles']
          }
        }
      },
      required: ['tasks']
    };

    const result = await this.llmClient.generateJSON<{ tasks: Omit<Task, 'acceptanceCriteria' | 'dependencies' | 'priority' | 'status'>[] }>(prompt, schema);
    
    // Fill in defaults for fields that will be populated by other engines later
    return result.tasks.map(t => ({
      ...t,
      acceptanceCriteria: [],
      dependencies: [],
      priority: 'Média', // Default, to be assigned by PriorityEngine
      status: 'TODO'
    })) as Task[];
  }
}
