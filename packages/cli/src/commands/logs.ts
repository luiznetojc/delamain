import fs from 'fs/promises';
import path from 'path';
import pc from 'picocolors';

export async function logs() {
  const logsDir = path.join(process.cwd(), '.ai-platform', 'logs');
  
  try {
    let files: string[] = [];
    try {
      files = await fs.readdir(logsDir);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        console.log(pc.yellow('Nenhum log disponível.'));
        return;
      }
      throw error;
    }
    
    const logFiles = files.filter(f => f.endsWith('.log'));
    
    if (logFiles.length === 0) {
      console.log(pc.yellow('Nenhum log disponível.'));
      return;
    }
    
    console.log(pc.cyan('Logs encontrados:'));
    for (const file of logFiles) {
      console.log(pc.blue(`\n--- ${file} ---`));
      const content = await fs.readFile(path.join(logsDir, file), 'utf-8');
      console.log(content);
    }
  } catch (error: any) {
    console.error(pc.red(`Erro ao ler logs: ${error.message}`));
    process.exit(1);
  }
}
