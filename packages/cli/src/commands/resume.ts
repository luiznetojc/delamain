import fs from 'fs/promises';
import path from 'path';
import ora from 'ora';
import pc from 'picocolors';

export async function resume() {
  const pausedDir = path.join(process.cwd(), '.ai-platform', 'paused');
  const backlogDir = path.join(process.cwd(), '.ai-platform', 'backlog');
  
  const spinner = ora('Resuming paused tasks...').start();
  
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
      spinner.info(pc.yellow('No paused tasks found.'));
      return;
    }
    
    for (const file of mdFiles) {
      const source = path.join(pausedDir, file);
      const dest = path.join(backlogDir, file);
      await fs.rename(source, dest);
    }
    
    spinner.succeed(pc.green(`${mdFiles.length} task(s) moved back to the backlog.`));
    console.log(pc.cyan("Run 'dlm-flow run' to start execution."));
  } catch (error: any) {
    spinner.fail(pc.red(`Failed to resume tasks: ${error.message}`));
    process.exit(1);
  }
}
