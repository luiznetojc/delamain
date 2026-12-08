import { Command } from 'commander';
import pc from 'picocolors';
import ora from 'ora';
import { AntigravityProvider } from '@delamain/antigravity-provider';
import { createPlanningEngine } from '@delamain/planner';

export function createFeatureCommand() {
  return new Command('feature')
    .description('Descrever uma funcionalidade para gerar épicos e tarefas no backlog.')
    .argument('<description...>', 'Descrição da funcionalidade')
    .action(async (descriptionArgs: string[]) => {
      const description = descriptionArgs.join(' ');
      console.log(pc.cyan('Iniciando o Planning Engine...'));
      
      try {
        const provider = new AntigravityProvider();
        
        // Wrapper LLMClient para o Planning Engine
        const llmClient = {
          generateText: async (prompt: string) => {
            const result = await provider.execute(prompt, undefined, (chunk) => {
              process.stdout.write(pc.dim(chunk));
            });
            console.log(); // Newline after stream
            return result;
          },
          generateJSON: async <T>(prompt: string, schema: any) => {
            const jsonPrompt = `${prompt}\nResponda APENAS em JSON válido conforme este schema: ${JSON.stringify(schema)}. Não inclua blocos markdown.`;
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
          context: 'Projeto atual',
          objective: 'Implementar a funcionalidade solicitada',
          constraints: 'Nenhuma restrição específica',
          onProgress: (msg) => {
            console.log(pc.blue(`\n▶ ${msg}`));
          }
        });

        console.log(pc.green(`\n✔ Planejamento concluído! ${result.tasks.length} tarefas e ${result.epics.length} épicos gerados no backlog.`));
        
      } catch (error: any) {
        console.error(pc.red('\n✖ Falha ao planejar a funcionalidade.'));
        console.error(pc.red(`Detalhes: ${error.message}`));
        process.exit(1);
      }
    });
}
