import { Command } from 'commander';
import pc from 'picocolors';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { AntigravityProvider } from '@delamain/antigravity-provider';

export function createUnderstandCommand() {
  return new Command('understand')
    .description('Compreender o repositório e gerar base de conhecimento')
    .action(async () => {
      const spinner = ora('Analisando o projeto local...').start();
      try {
        const rootPath = process.cwd();
        const pkgPath = path.join(rootPath, 'package.json');
        
        let pkgContent = 'Não encontrado';
        if (fs.existsSync(pkgPath)) {
          pkgContent = fs.readFileSync(pkgPath, 'utf8');
        }

        const prompt = `Faça um sumário da arquitetura deste projeto baseado no package.json e explique qual o provável propósito do repositório em um documento markdown focado.\n\nPACKAGE:\n${pkgContent}`;
        
        spinner.text = 'O Antigravity CLI está extraindo o contexto arquitetural...';
        
        const provider = new AntigravityProvider();
        const architectureSummary = await provider.execute(prompt);

        const knowledgeDir = path.join(rootPath, '.ai-platform', 'knowledge');
        if (!fs.existsSync(knowledgeDir)) {
          fs.mkdirSync(knowledgeDir, { recursive: true });
        }

        fs.writeFileSync(path.join(knowledgeDir, 'architecture.md'), architectureSummary, 'utf8');

        spinner.succeed(pc.green('Contexto de memória preenchido com sucesso em .ai-platform/knowledge/architecture.md!'));
      } catch (error: any) {
        spinner.fail(pc.red('Falha ao processar o entendimento do projeto.'));
        console.error(pc.red(`Detalhes: ${error.message}`));
      }
    });
}
