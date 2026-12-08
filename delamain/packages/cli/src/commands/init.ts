import { Command } from 'commander';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';
import ora from 'ora';

export function createInitCommand() {
  const initCmd = new Command('init')
    .description('Initialize Delamain in the current project')
    .action(async () => {
      const spinner = ora('Inicializando o Delamain no projeto...').start();
      
      try {
        const configDir = path.join(process.cwd(), '.ai-platform');
        const dirsToCreate = [
          configDir,
          path.join(configDir, 'tasks'),
          path.join(configDir, 'backlog'),
          path.join(configDir, 'running'),
          path.join(configDir, 'done'),
          path.join(configDir, 'failed'),
          path.join(configDir, 'review'),
          path.join(configDir, 'knowledge'),
          path.join(configDir, 'docs'),
          path.join(configDir, 'logs'),
          path.join(configDir, 'context'),
          path.join(configDir, 'state'),
        ];

        // Simulando um tempo de processo
        spinner.text = 'Criando estrutura de pastas...';
        await new Promise(resolve => setTimeout(resolve, 800));

        dirsToCreate.forEach(dir => {
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
        });

        spinner.text = 'Gerando configurações iniciais...';
        await new Promise(resolve => setTimeout(resolve, 800));

        const configPath = path.join(configDir, 'config.yaml');
        if (!fs.existsSync(configPath)) {
          fs.writeFileSync(configPath, 'provider: antigravity\\nversion: 1.0\\n');
        }

        spinner.succeed(pc.green('Inicialização concluída com sucesso!'));
        console.log(pc.gray(' └─ Criada a estrutura .ai-platform/ e configuração padrão.'));
        
      } catch (error: any) {
        spinner.fail(pc.red('Erro ao inicializar o Delamain.'));
        console.error(pc.red(`Detalhes do erro: ${error.message}`));
        process.exit(1);
      }
    });
  
  return initCmd;
}
