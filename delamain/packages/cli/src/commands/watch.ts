import fs from 'fs/promises';
import path from 'path';
import pc from 'picocolors';

export async function watch() {
  const backlogDir = path.join(process.cwd(), '.ai-platform', 'backlog');
  
  console.log(pc.cyan('Iniciando o modo watch... Pressione Ctrl+C para sair.'));
  
  setInterval(async () => {
    try {
      let files: string[] = [];
      try {
        files = await fs.readdir(backlogDir);
      } catch (error: any) {
        if (error.code !== 'ENOENT') throw error;
      }
      
      const mdFiles = files.filter(f => f.endsWith('.md'));
      
      if (mdFiles.length > 0) {
        console.log(pc.green("Novas tarefas encontradas! Execute 'delamain run'."));
      }
    } catch (error: any) {
      console.error(pc.red(`Erro ao verificar backlog: ${error.message}`));
    }
  }, 3000);
}
