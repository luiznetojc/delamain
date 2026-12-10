import { FeatureAnalyzer, FeatureAnalysisResult, PlanningContext, LLMClient } from '../types';
import { FEATURE_ANALYZER_PROMPT } from '../prompts/feature-analyzer.prompt';

export class DefaultFeatureAnalyzer implements FeatureAnalyzer {
  constructor(private llmClient: LLMClient) {}

  async analyze(context: PlanningContext): Promise<FeatureAnalysisResult> {
    let prompt = FEATURE_ANALYZER_PROMPT
      .replace('{{title}}', context.title)
      .replace('{{description}}', context.description)
      .replace('{{context}}', context.context)
      .replace('{{objective}}', context.objective)
      .replace('{{constraints}}', context.constraints);

    const schema = {
      type: 'object',
      properties: {
        domain: { type: 'string' },
        affectedModules: { type: 'array', items: { type: 'string' } },
        technologies: { type: 'array', items: { type: 'string' } },
        risks: { type: 'array', items: { type: 'string' } },
        integrations: { type: 'array', items: { type: 'string' } },
        impact: { type: 'string' },
      },
      required: ['domain', 'affectedModules', 'technologies', 'risks', 'integrations', 'impact']
    };

    return await this.llmClient.generateJSON<FeatureAnalysisResult>(prompt, schema);
  }
}
