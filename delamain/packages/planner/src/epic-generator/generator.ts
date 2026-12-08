import { EpicGenerator, Epic, PlanningContext, FeatureAnalysisResult, LLMClient } from '../types';
import { EPIC_GENERATOR_PROMPT } from '../prompts/epic-generator.prompt';

export class DefaultEpicGenerator implements EpicGenerator {
  constructor(private llmClient: LLMClient) {}

  async generate(context: PlanningContext, analysis: FeatureAnalysisResult): Promise<Epic[]> {
    let prompt = EPIC_GENERATOR_PROMPT
      .replace('{{title}}', context.title)
      .replace('{{description}}', context.description)
      .replace('{{objective}}', context.objective)
      .replace('{{domain}}', analysis.domain)
      .replace('{{affectedModules}}', analysis.affectedModules.join(', '))
      .replace('{{technologies}}', analysis.technologies.join(', '))
      .replace('{{risks}}', analysis.risks.join(', '))
      .replace('{{integrations}}', analysis.integrations.join(', '));

    const schema = {
      type: 'object',
      properties: {
        epics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              description: { type: 'string' },
              features: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'description', 'features']
          }
        }
      },
      required: ['epics']
    };

    const result = await this.llmClient.generateJSON<{ epics: Epic[] }>(prompt, schema);
    return result.epics;
  }
}
