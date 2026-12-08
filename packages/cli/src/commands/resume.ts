import fs from 'fs/promises';
import path from 'path';
import ora from 'ora';
import pc from 'picocolors';

export async function resume() {
  const pausedDir = path.join(process.cwd(), '.ai-platform', 'paused');
  const backlogDir = path.join(process.cwd(), '.ai-platform', 'backlog');
  
  const spinner = ora('Retomando tarefas pausadas...').start();
  
  try {
    await fs.mkdir(backlogDir, { recursive: true });
    
    let files: string[] = [];
    try {
      files = await fs.readdir(pausedDir);
    } catch (error: any) {
      if (error.code !== 'ENOENT') throw error;
    }
    
    const mdFiles = files.filter(f => f.endsWith('.md'));
    
    if (mdFiles.length === 0) {
      spinner.info(pc.yellow('Nenhuma tarefa pausada encontrada.'));
      return;
    }
    
    for (const file of mdFiles) {
      const source = path.join(pausedDir, file);
      const dest = path.join(backlogDir, file);
      await fs.rename(source, dest);
    }
    
    spinner.succeed(pc.green(`${mdFiles.length} tarefa(s) movida(s) para o backlog.`));
    console.log(pc.cyan("Execute 'delamain run' para iniciar a execução."));
  } catch (error: any) {
    spinner.fail(pc.red(`Erro ao retomar tarefas: ${error.message}`));
    process.exit(1);
  }
}
