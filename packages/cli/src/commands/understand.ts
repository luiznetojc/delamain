import { Command } from 'commander';
import pc from 'picocolors';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { AntigravityProvider } from '@delamain/antigravity-provider';

export function createUnderstandCommand() {
  return new Command('understand')
    .description('Understand the repository and build a knowledge base')
    .action(async () => {
      const spinner = ora('Analisando o projeto local...').start();
      try {
        const rootPath = process.cwd();
        const pkgPath = path.join(rootPath, 'package.json');
        
        let pkgContent = 'Not found';
        if (fs.existsSync(pkgPath)) {
          pkgContent = fs.readFileSync(pkgPath, 'utf8');
        }

        const prompt = `Summarize the architecture of this project based on its package.json and explain the likely purpose of the repository in a focused markdown document.\n\nPACKAGE:\n${pkgContent}`;
        
        spinner.text = 'Antigravity CLI is extracting architectural context...';
        
        const provider = new AntigravityProvider();
        const architectureSummary = await provider.execute(prompt);

        const knowledgeDir = path.join(rootPath, '.ai-platform', 'knowledge');
        if (!fs.existsSync(knowledgeDir)) {
          fs.mkdirSync(knowledgeDir, { recursive: true });
        }

        fs.writeFileSync(path.join(knowledgeDir, 'architecture.md'), architectureSummary, 'utf8');

        spinner.succeed(pc.green('Memory context written to .ai-platform/knowledge/architecture.md!'));
      } catch (error: any) {
        spinner.fail(pc.red('Falha ao processar o entendimento do projeto.'));
        console.error(pc.red(`Detalhes: ${error.message}`));
      }
    });
}
