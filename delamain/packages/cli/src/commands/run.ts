import { Command } from 'commander';
import { TaskRunner } from '@delamain/runner';
import { renderDashboard } from '@delamain/dashboard';

export function createRunCommand() {
  return new Command('run')
    .description('Run tasks from the backlog with TUI Dashboard')
    .action(async () => {
      // Clear console before starting TUI
      console.clear();
      
      const runner = new TaskRunner({ workspaceRoot: process.cwd() });
      
      // Mounts the React Ink UI, which will internally trigger runner.runNext()
      renderDashboard({ runner });
    });
}
