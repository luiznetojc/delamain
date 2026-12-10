import { Command } from 'commander';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import { AntigravityProvider } from '@delamain/antigravity-provider';

export function createPlanCommand() {
  return new Command('plan')
    .description('Create an architectural design doc based on the argument')
    .argument('<description>', 'Description of what to plan')
    .action(async (description) => {
      const spinner = ora('Planning architecture...').start();
      try {
        const provider = new AntigravityProvider();
        const prompt = `Write a comprehensive architectural design doc for the following request, output in markdown:\n\n${description}`;
        const result = await provider.execute(prompt);

        const outDir = path.join(process.cwd(), '.ai-platform', 'docs');
        if (!fs.existsSync(outDir)) {
            fs.mkdirSync(outDir, { recursive: true });
        }
        const outPath = path.join(outDir, 'plan.md');
        fs.writeFileSync(outPath, result);

        spinner.succeed(pc.green(`Plan saved to ${outPath}`));
      } catch (error: any) {
        spinner.fail(pc.red('Error during planning.'));
        console.error(pc.red(error.message));
        process.exit(1);
      }
    });
}
