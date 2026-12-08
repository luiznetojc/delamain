import { describe, it, expect, vi } from 'vitest';
import {
  WorkflowEngine,
  MemoryEventBus,
  PromptBuilder,
  AIProvider,
  AgentContext,
  Task,
  TaskResult,
  PlatformEvent,
} from '../packages/core/src/index';
import { PlannerAgent, DeveloperAgent } from '../packages/agents/base-agent/src/index';

class StubProvider implements AIProvider {
  constructor(
    public readonly name: string,
    private readonly failOnKeyword?: string
  ) {}

  async execute(prompt: string): Promise<string> {
    if (this.failOnKeyword && prompt.includes(this.failOnKeyword)) {
      throw new Error(`${this.name}: simulated provider execution error`);
    }
    return `[${this.name}] executed (${prompt.length} chars)`;
  }

  async newSession(projectId: string): Promise<string> {
    return `${this.name}-${projectId}`;
  }

  async closeSession(): Promise<void> {}
  async uploadContext(): Promise<void> {}

  async executeTask(task: Task): Promise<TaskResult> {
    return { success: true, output: `[${this.name}] ${task.id}` };
  }

  async getStatus(): Promise<'idle' | 'running' | 'error'> {
    return 'idle';
  }

  async cancel(): Promise<void> {}
}

const baseContext: AgentContext = {
  projectId: 'delamain-demo',
  architecture: 'Clean Architecture + Hexagonal',
  recentDecisions: 'ADR-001: Provider-agnostic core',
  relevantFiles: ['packages/core/src/usecases/workflow/WorkflowEngine.ts'],
};

const baseTask: Task = {
  id: 'TASK-001',
  title: 'Implement auth middleware',
  description: 'Add JWT validation middleware with unit tests',
  status: 'pending',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('WorkflowEngine (Provider-Agnostic Orchestration)', () => {
  it('runs the exact same YAML workflow identically across different AI providers', async () => {
    const workflowYaml = `
workflow:
  - Planner
  - Developer
`;
    const providers = [
      new StubProvider('claude-code-adapter'),
      new StubProvider('codex-adapter'),
      new StubProvider('copilot-adapter'),
      new StubProvider('antigravity-adapter'),
    ];

    for (const provider of providers) {
      const eventBus = new MemoryEventBus();
      const emittedTypes: string[] = [];
      for (const type of ['WorkflowStarted', 'AgentStarted', 'AgentFinished', 'WorkflowFinished']) {
        eventBus.subscribe(type, (e: PlatformEvent) => {
          emittedTypes.push(e.type);
        });
      }

      const promptBuilder = new PromptBuilder();
      const agents = new Map();
      agents.set('Planner', new PlannerAgent(provider, promptBuilder));
      agents.set('Developer', new DeveloperAgent(provider, promptBuilder));

      const engine = new WorkflowEngine(agents, eventBus);
      await engine.executeWorkflow(workflowYaml, baseContext, baseTask);

      expect(emittedTypes).toEqual([
        'WorkflowStarted',
        'AgentStarted',
        'AgentFinished',
        'AgentStarted',
        'AgentFinished',
        'WorkflowFinished',
      ]);
    }
  });

  it('halts pipeline and emits WorkflowFailed when an agent fails (remediation gate)', async () => {
    const workflowYaml = `
workflow:
  - Planner
  - Developer
`;
    const eventBus = new MemoryEventBus();
    const events: PlatformEvent[] = [];
    for (const type of ['WorkflowStarted', 'AgentStarted', 'AgentFinished', 'WorkflowFailed', 'WorkflowFinished']) {
      eventBus.subscribe(type, (e) => {
        events.push(e);
      });
    }

    const failingProvider = new StubProvider('codex-adapter', 'JWT validation');
    const promptBuilder = new PromptBuilder();
    const planner = new PlannerAgent(failingProvider, promptBuilder);
    const developer = new DeveloperAgent(failingProvider, promptBuilder);
    const devSpy = vi.spyOn(developer, 'execute');

    const agents = new Map();
    agents.set('Planner', planner);
    agents.set('Developer', developer);

    const engine = new WorkflowEngine(agents, eventBus);
    await engine.executeWorkflow(workflowYaml, baseContext, baseTask);

    expect(devSpy).not.toHaveBeenCalled();
    expect(events.map((e) => e.type)).toEqual([
      'WorkflowStarted',
      'AgentStarted',
      'AgentFinished',
      'WorkflowFailed',
    ]);
    const failEvent = events.find((e) => e.type === 'WorkflowFailed');
    expect(failEvent?.payload.step).toBe('Planner');
    expect(failEvent?.payload.error).toContain('simulated provider execution error');
  });

  it('throws on unknown agent or invalid YAML workflow structure', async () => {
    const eventBus = new MemoryEventBus();
    const engine = new WorkflowEngine(new Map(), eventBus);

    await expect(engine.executeWorkflow('workflow: invalid-string', baseContext, baseTask)).rejects.toThrow(
      'Invalid workflow format'
    );
    await expect(engine.executeWorkflow('workflow:\n  - NonExistent', baseContext, baseTask)).rejects.toThrow(
      'Agent NonExistent not found'
    );
  });
});
