import fs from 'fs/promises';
import path from 'path';
import ora from 'ora';
import pc from 'picocolors';

export async function pause() {
  const runningDir = path.join(process.cwd(), '.ai-platform', 'running');
  const pausedDir = path.join(process.cwd(), '.ai-platform', 'paused');
  
  const spinner = ora('Pausando tarefas em execução...').start();
  
  try {
    await fs.mkdir(pausedDir, { recursive: true });
    
    let files: string[] = [];
    try {
      files = await fs.readdir(runningDir);
    } catch (error: any) {
      if (error.code !== 'ENOENT') throw error;
    }
    
    const mdFiles = files.filter(f => f.endsWith('.md'));
    
    if (mdFiles.length === 0) {
      spinner.info(pc.yellow('Nenhuma tarefa em execução para pausar.'));
      return;
    }
    
    for (const file of mdFiles) {
      const source = path.join(runningDir, file);
      const dest = path.join(pausedDir, file);
      await fs.rename(source, dest);
    }
    
    spinner.succeed(pc.green(`${mdFiles.length} tarefa(s) pausada(s) com sucesso.`));
  } catch (error: any) {
    spinner.fail(pc.red(`Erro ao pausar tarefas: ${error.message}`));
    process.exit(1);
  }
}
