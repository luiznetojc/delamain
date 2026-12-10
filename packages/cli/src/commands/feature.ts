import { Command } from 'commander';
import pc from 'picocolors';
import ora from 'ora';
import { AntigravityProvider } from '@delamain/antigravity-provider';
import { createPlanningEngine } from '@delamain/planner';

export function createFeatureCommand() {
  return new Command('feature')
    .description('Describe a feature to generate epics and tasks in the backlog')
    .argument('<description...>', 'Feature description')
    .action(async (descriptionArgs: string[]) => {
      const description = descriptionArgs.join(' ');
      console.log(pc.cyan('Starting the Planning Engine...'));
      
      try {
        const provider = new AntigravityProvider();
        
        // LLMClient wrapper for the Planning Engine
        const llmClient = {
          generateText: async (prompt: string) => {
            const result = await provider.execute(prompt, undefined, (chunk) => {
              process.stdout.write(pc.dim(chunk));
            });
            console.log(); // Newline after stream
            return result;
          },
          generateJSON: async <T>(prompt: string, schema: any) => {
            const jsonPrompt = `${prompt}\nRespond ONLY with valid JSON matching this schema: ${JSON.stringify(schema)}. Do not include markdown code fences.`;
            const raw = await provider.execute(jsonPrompt, undefined, (chunk) => {
              process.stdout.write(pc.dim(chunk));
            });
            console.log(); // Newline after stream
            const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(clean) as T;
          }
        };

        const engine = createPlanningEngine(process.cwd(), llmClient);
        
        const result = await engine.planFeature({
          title: description.substring(0, 50),
          description: description,
          context: 'Current project',
          objective: 'Implement the requested feature',
          constraints: 'No specific constraints',
          onProgress: (msg) => {
            console.log(pc.blue(`\n▶ ${msg}`));
          }
        });

        console.log(pc.green(`\n✔ Planning complete! ${result.tasks.length} tasks and ${result.epics.length} epics added to the backlog.`));
        
      } catch (error: any) {
        console.error(pc.red('\n✖ Failed to plan the feature.'));
        console.error(pc.red(`Details: ${error.message}`));
        process.exit(1);
      }
    });
}
