import { eventBus } from '../events/index.js';

export const setupMockEvents = () => {
  // Simulate Workflow Start
  setTimeout(() => {
    eventBus.emit('WorkflowStarted', {
      workflowId: 'WF-' + Math.floor(Math.random() * 1000),
      projectName: 'Delamain Core',
      provider: 'AWS',
      branch: 'main',
      timestamp: Date.now(),
    });
    eventBus.emit('LogEmitted', {
      level: 'INFO',
      message: 'Initializing AI platform pipeline...',
      timestamp: Date.now(),
    });
  }, 500);

  // Simulate Planner Agent Start
  setTimeout(() => {
    eventBus.emit('AgentStarted', {
      agentId: 'A-PLAN',
      type: 'Planner',
      provider: 'GPT-4',
      timestamp: Date.now(),
    });
    eventBus.emit('LogEmitted', {
      level: 'DEBUG',
      message: 'Planner agent booting up...',
      timestamp: Date.now(),
    });
  }, 2000);

  // Simulate Task 1
  setTimeout(() => {
    eventBus.emit('TaskStarted', {
      taskId: 'TASK-001',
      title: 'Analyze requirements',
      agentType: 'Planner',
      timestamp: Date.now(),
    });
  }, 3000);

  // Simulate Task 1 Completion
  setTimeout(() => {
    eventBus.emit('TaskCompleted', {
      taskId: 'TASK-001',
      title: 'Analyze requirements',
      agentType: 'Planner',
      timestamp: Date.now(),
      durationMs: 2000,
    });
    eventBus.emit('LogEmitted', {
      level: 'SUCCESS',
      message: 'Requirements analyzed successfully.',
      timestamp: Date.now(),
    });
  }, 5000);

  // Simulate Memory and Metrics
  setInterval(() => {
    eventBus.emit('LogEmitted', {
      level: 'TRACE',
      message: `System heart-beat. Mem: ${Math.floor(Math.random() * 100)}MB`,
      timestamp: Date.now(),
    });
  }, 3000);
};
