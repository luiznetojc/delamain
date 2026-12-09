import { Command } from 'commander';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';

export function createStatusCommand() {
  return new Command('status')
    .description('Show system status summary')
    .action(() => {
      console.log(pc.cyan('\n🔍 System Status:\n'));
      
      const baseDir = path.join(process.cwd(), '.ai-platform');
      
      // Config
      const configPath = path.join(baseDir, 'config.yaml');
      let provider = 'Unknown';
      if (fs.existsSync(configPath)) {
          const configContent = fs.readFileSync(configPath, 'utf8');
          const providerMatch = configContent.match(/provider:\s*(.+)/);
          if (providerMatch) {
              provider = providerMatch[1].trim();
          }
      }
      console.log(`Current Provider: ${pc.yellow(provider)}`);

      // Tasks count
      const dirs = ['backlog', 'running', 'done', 'failed', 'paused'];
      let totalTasks = 0;
      dirs.forEach(dirName => {
        const dirPath = path.join(baseDir, dirName);
        if (fs.existsSync(dirPath)) {
            totalTasks += fs.readdirSync(dirPath).filter(f => !fs.statSync(path.join(dirPath, f)).isDirectory()).length;
        }
      });
      
      console.log(`Total Tasks: ${pc.blue(totalTasks.toString())}`);
      console.log();
    });
}
