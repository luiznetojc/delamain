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
  .name('delamain')
  .description(pc.cyan('Delamain - AI Development Platform CLI'))
  .version('1.0.0');

// Register commands
program.addCommand(createInitCommand());
program.addCommand(createAnalyzeCommand());
program.addCommand(createUnderstandCommand());
program.addCommand(createFeatureCommand());
program.addCommand(createPlanCommand());
program.addCommand(createRunCommand());
program.addCommand(new Command('resume').description('Retomar tarefas pausadas').action(resume));
program.addCommand(new Command('pause').description('Pausar tarefas em execução').action(pause));
program.addCommand(new Command('watch').description('Monitorar backlog por novas tarefas').action(watch));
program.addCommand(createStatusCommand());
program.addCommand(createTasksCommand());
program.addCommand(new Command('logs').description('Visualizar logs de execução').action(logs));
program.addCommand(new Command('providers').description('Listar providers disponíveis').action(providersCommand));
program.addCommand(new Command('agents').description('Listar agentes disponíveis').action(agentsCommand));
program.addCommand(new Command('capabilities').description('Listar capacidades disponíveis').action(capabilitiesCommand));
program.addCommand(new Command('doctor').description('Diagnosticar ambiente e configuração').action(doctorCommand));
program.addCommand(new Command('update').description('Atualizar o CLI').action(updateCommand));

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
