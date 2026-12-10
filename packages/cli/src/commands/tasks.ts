import { Command } from 'commander';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';

export function createTasksCommand() {
  return new Command('tasks')
    .description('List tasks in .ai-platform')
    .action(() => {
      const dirs = ['backlog', 'running', 'done', 'failed', 'paused'];
      const baseDir = path.join(process.cwd(), '.ai-platform');

      console.log(pc.cyan('\n📋 Task Summary:\n'));

      dirs.forEach(dirName => {
        const dirPath = path.join(baseDir, dirName);
        let count = 0;
        let files: string[] = [];
        
        if (fs.existsSync(dirPath)) {
            files = fs.readdirSync(dirPath).filter(f => !fs.statSync(path.join(dirPath, f)).isDirectory());
            count = files.length;
        }

        const color = dirName === 'done' ? pc.green : 
                      dirName === 'failed' ? pc.red : 
                      dirName === 'running' ? pc.blue : 
                      dirName === 'paused' ? pc.yellow : pc.gray;
                      
        console.log(`${color(dirName.toUpperCase())}: ${count} tasks`);
        if (count > 0) {
            files.forEach(f => console.log(`  └─ ${f}`));
        }
      });
      console.log();
    });
}
