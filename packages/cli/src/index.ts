#!/usr/bin/env node

import { Command } from 'commander';
import pc from 'picocolors';
import { createInitCommand } from './commands/init';
import { createAnalyzeCommand } from './commands/analyze';
import { createUnderstandCommand } from './commands/understand';
import { createFeatureCommand } from './commands/feature';
import { createPlanCommand } from './commands/plan';
import { createRunCommand } from './commands/run';
import { createStatusCommand } from './commands/status';
import { createTasksCommand } from './commands/tasks';
import { resume } from './commands/resume';
import { pause } from './commands/pause';
import { watch } from './commands/watch';
import { logs } from './commands/logs';
import { providersCommand } from './commands/providers';
import { agentsCommand } from './commands/agents';
import { capabilitiesCommand } from './commands/capabilities';
import { doctorCommand } from './commands/doctor';
import { updateCommand } from './commands/update';

const program = new Command();

program
  .name('dlm-flow')
  .description(pc.cyan('Delamain orchestrator - plan and run multi-agent engineering workflows'))
  .version('1.0.0');

// Register commands
program.addCommand(createInitCommand());
program.addCommand(createAnalyzeCommand());
program.addCommand(createUnderstandCommand());
program.addCommand(createFeatureCommand());
program.addCommand(createPlanCommand());
program.addCommand(createRunCommand());
program.addCommand(new Command('resume').description('Resume paused tasks').action(resume));
program.addCommand(new Command('pause').description('Pause running tasks').action(pause));
program.addCommand(new Command('watch').description('Watch the backlog for new tasks').action(watch));
program.addCommand(createStatusCommand());
program.addCommand(createTasksCommand());
program.addCommand(new Command('logs').description('Show execution logs').action(logs));
program.addCommand(new Command('providers').description('List available providers').action(providersCommand));
program.addCommand(new Command('agents').description('List available agents').action(agentsCommand));
program.addCommand(new Command('capabilities').description('List available capabilities').action(capabilitiesCommand));
program.addCommand(new Command('doctor').description('Diagnose environment and configuration').action(doctorCommand));
program.addCommand(new Command('update').description('Update the CLI').action(updateCommand));

program.on('command:*', () => {
  console.error(pc.red('Invalid command: %s\nSee --help for a list of available commands.'), program.args.join(' '));
  process.exit(1);
});

if (!process.argv.slice(2).length) {
  console.log(pc.cyan(`
   ____       __                     _     
  / __ \___  / /___ _____ ___  ____ _(_)___ 
 / / / / _ \/ / __ \`/ __ \`__ \/ __ \`/ / __ \
/ /_/ /  __/ / /_/ / / / / / / /_/ / / / / /
\____/\___/_/\__,_/_/ /_/ /_/\__,_/_/_/ /_/ 

`));
  program.outputHelp();
} else {
  program.parse(process.argv);
}
