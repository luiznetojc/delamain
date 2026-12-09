import { Command } from 'commander';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import { AntigravityProvider } from '@delamain/antigravity-provider';

export function createAnalyzeCommand() {
  return new Command('analyze')
    .description('Analyze the project for bugs and improvements')
    .argument('[target]', 'File or directory to analyze', 'package.json')
    .action(async (target) => {
      const spinner = ora(`Reading ${target}...`).start();
      try {
        const targetPath = path.resolve(process.cwd(), target);
        if (!fs.existsSync(targetPath)) {
            spinner.fail(pc.red(`Target not found: ${targetPath}`));
            process.exit(1);
        }
        
        let content = '';
        const stat = fs.statSync(targetPath);
        if (stat.isFile()) {
            content = fs.readFileSync(targetPath, 'utf8');
        } else if (stat.isDirectory()) {
            const files = fs.readdirSync(targetPath).filter(f => f.endsWith('.ts') || f.endsWith('.js') || f.endsWith('.json')).slice(0, 5);
            for (const file of files) {
                const fp = path.join(targetPath, file);
                if (fs.statSync(fp).isFile()) {
                    content += `\n--- ${file} ---\n` + fs.readFileSync(fp, 'utf8');
                }
            }
        }

        spinner.text = 'Analyzing with AntigravityProvider...';
        const provider = new AntigravityProvider();
        const prompt = `Analyze the following code for bugs and improvements and output markdown:\n\n${content}`;
        const result = await provider.execute(prompt);

        const outDir = path.join(process.cwd(), '.ai-platform', 'docs');
        if (!fs.existsSync(outDir)) {
            fs.mkdirSync(outDir, { recursive: true });
        }
        const outPath = path.join(outDir, 'analysis.md');
        fs.writeFileSync(outPath, result);

        spinner.succeed(pc.green(`Analysis saved to ${outPath}`));
      } catch (error: any) {
        spinner.fail(pc.red('Error during analysis.'));
        console.error(pc.red(error.message));
        process.exit(1);
      }
    });
}
