#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import { Command } from 'commander';
import { DashboardScreen, TasksScreen, AgentsScreen, LogsScreen } from './screens/index.js';
import { eventBus } from './events/index.js';
import { usePipelineStore } from './stores/usePipelineStore.js';
import { setupMockEvents } from './utils/mockEvents.js';
import { registerPlanningCommands } from './commands/planning.js';

const program = new Command();

program
  .name('dlm-tui')
  .description('Delamain interactive terminal dashboard')
  .version('1.0.0');

const mountScreen = (ScreenComponent: React.FC) => {
  // Bind EventBus to Store here
  eventBus.on('WorkflowStarted', usePipelineStore.getState().startWorkflow);
  eventBus.on('WorkflowFinished', usePipelineStore.getState().finishWorkflow);
  eventBus.on('TaskStarted', usePipelineStore.getState().startTask);
  eventBus.on('TaskCompleted', usePipelineStore.getState().completeTask);
  eventBus.on('TaskFailed', usePipelineStore.getState().failTask);
  eventBus.on('AgentStarted', usePipelineStore.getState().startAgent);
  eventBus.on('AgentFinished', usePipelineStore.getState().finishAgent);
  eventBus.on('LogEmitted', usePipelineStore.getState().addLog);
  // Optional: add timeline updates for major events
  eventBus.on('TaskCompleted', (payload) => {
    usePipelineStore.getState().addTimelineEvent(`Task ${payload.title} Completed`);
  });

  // For testing UI without core
  setupMockEvents();

  // Start the Ink React app
  render(<ScreenComponent />);
};

registerPlanningCommands(program);

program
  .command('watch')
  .description('Open the live dashboard')
  .action(() => {
    mountScreen(DashboardScreen);
  });

program
  .command('status')
  .description('Show the current status dashboard')
  .action(() => {
    mountScreen(DashboardScreen);
  });

program
  .command('tasks')
  .description('Show all tasks')
  .action(() => {
    mountScreen(TasksScreen);
  });

program
  .command('agents')
  .description('Show all agents')
  .action(() => {
    mountScreen(AgentsScreen);
  });

program
  .command('logs')
  .description('Show system logs')
  .action(() => {
    mountScreen(LogsScreen);
  });

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  // Default to dashboard
  mountScreen(DashboardScreen);
}
