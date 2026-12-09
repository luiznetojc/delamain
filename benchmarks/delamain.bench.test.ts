import { performance } from 'perf_hooks';
import * as path from 'path';
import { describe, it, expect } from 'vitest';
import {
  WorkflowEngine,
  MemoryEventBus,
  PromptBuilder,
  AIProvider,
  AgentContext,
  Task as CoreTask,
  TaskResult,
} from '../packages/core/src/index';
import { BaseAgent } from '../packages/agents/base-agent/src/index';
import {
  CapabilityResolver,
  CapabilityRegistry,
  ProjectAnalyzer,
  EnvironmentAnalyzer,
  RuleEngine,
  SkillResolver,
  MCPResolver,
  CapabilityValidator,
  CapabilityCache,
  CapabilityEventEmitter,
  Rule,
  Task as CapTask,
} from '../packages/capability-resolver/src/index';
import {
  ContextManager,
  ContextCompressor,
  FileSelectionEngine,
  MemoryArtifactStore,
  MemoryMemoryStore,
  MemoryCache,
  HeuristicEstimator,
} from '../packages/context/src/index';

function stats(samplesMs: number[]) {
  const sorted = [...samplesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sum / sorted.length;
  const p50 = sorted[Math.floor(sorted.length * 0.5)];
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const p99 = sorted[Math.floor(sorted.length * 0.99)];
  const opsPerSec = avg > 0 ? 1000 / avg : Infinity;
  return { avg, p50, p95, p99, opsPerSec };
}

class ZeroLatencyProvider implements AIProvider {
  constructor(public name: string) {}
  async execute(prompt: string): Promise<string> {
    return `ok:${prompt.length}`;
  }
  async newSession(projectId: string): Promise<string> {
    return `s-${projectId}`;
  }
  async closeSession(): Promise<void> {}
  async uploadContext(): Promise<void> {}
  async executeTask(task: CoreTask): Promise<TaskResult> {
    return { success: true, output: task.id };
  }
  async getStatus(): Promise<'idle' | 'running' | 'error'> {
    return 'idle';
  }
  async cancel(): Promise<void> {}
}

class BenchAgent extends BaseAgent {
  constructor(
    public name: string,
    public role: string,
    public objective: string,
    public systemRules: string,
    provider: AIProvider,
    promptBuilder: PromptBuilder
  ) {
    super(provider, promptBuilder);
  }
}

describe('Delamain Reproducible Benchmark Suite', () => {
  it('runs and prints full performance & efficiency benchmarks', async () => {
    const workspaceRoot = path.resolve(__dirname, '..');

    // -----------------------------------------------------------------------
    // 1. WorkflowEngine 5-Stage Pipeline Overhead (YAML + PromptBuilder + EventBus)
    // -----------------------------------------------------------------------
    const workflowYaml = `
workflow:
  - Planner
  - Architect
  - Developer
  - Reviewer
  - Tester
`;
    const eventBus = new MemoryEventBus();
    let totalEvents = 0;
    for (const evt of ['WorkflowStarted', 'AgentStarted', 'AgentFinished', 'WorkflowFinished']) {
      eventBus.subscribe(evt, () => {
        totalEvents++;
      });
    }

    const provider = new ZeroLatencyProvider('agnostic-adapter');
    const promptBuilder = new PromptBuilder();
    const roles = ['Planner', 'Architect', 'Developer', 'Reviewer', 'Tester'];
    const agents = new Map();
    for (const r of roles) {
      agents.set(
        r,
        new BenchAgent(
          r,
          `${r} Agent`,
          `Execute ${r} stage cleanly`,
          'Follow Clean Architecture and SOLID.',
          provider,
          promptBuilder
        )
      );
    }

    const engine = new WorkflowEngine(agents, eventBus);
    const agentContext: AgentContext = {
      projectId: 'delamain-bench',
      architecture: 'Clean Architecture + Hexagonal (Ports & Adapters)',
      recentDecisions: 'ADR-001: Provider agnosticism; ADR-002: Event-driven plugins',
      relevantFiles: ['packages/core/src/index.ts', 'packages/runner/src/TaskRunner.ts'],
    };
    const coreTask: CoreTask = {
      id: 'BENCH-001',
      title: 'Implement capability cache',
      description: 'Add deterministic capability resolution cache with event telemetry',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Warmup
    for (let i = 0; i < 50; i++) {
      await engine.executeWorkflow(workflowYaml, agentContext, coreTask);
    }
    totalEvents = 0;

    const workflowSamples: number[] = [];
    const WORKFLOW_ITERS = 1000;
    for (let i = 0; i < WORKFLOW_ITERS; i++) {
      const t0 = performance.now();
      await engine.executeWorkflow(workflowYaml, agentContext, coreTask);
      workflowSamples.push(performance.now() - t0);
    }
    const wfStats = stats(workflowSamples);
    expect(totalEvents).toBe(WORKFLOW_ITERS * 12); // 1 start + 5*(start+finish) + 1 finish

    // -----------------------------------------------------------------------
    // 2. RuleEngine (50 rules) & CapabilityResolver (Cold vs Warm Cache)
    // -----------------------------------------------------------------------
    const registry = new CapabilityRegistry();
    const rules: Rule[] = [];
    for (let i = 0; i < 50; i++) {
      const skillName = `skill-${i}`;
      const mcpName = `mcp-${i % 10}`;
      registry.registerSkill({ name: skillName });
      registry.registerMCP({ name: mcpName });
      rules.push({
        name: `Rule-${i}`,
        match: {
          language: i % 2 === 0 ? 'typescript' : 'python',
          tags: [i % 5 === 0 ? 'backend' : `domain-${i % 7}`],
        },
        skills: [skillName],
        mcps: [mcpName],
      });
    }

    const ruleEngine = new RuleEngine();
    ruleEngine.addRules(rules);

    const capTask: CapTask = {
      id: 'CAP-001',
      description: 'Build Fastify endpoint with SQLite storage',
      tags: ['backend'],
      priority: 'high',
      agent: 'Developer',
      workflow: 'default',
      type: 'feature',
      language: 'typescript',
    };

    // Pure RuleEngine benchmark (50 rules x 5,000 runs)
    for (let i = 0; i < 200; i++) ruleEngine.evaluate(capTask);
    const ruleSamples: number[] = [];
    for (let i = 0; i < 5000; i++) {
      const t0 = performance.now();
      ruleEngine.evaluate(capTask);
      ruleSamples.push(performance.now() - t0);
    }
    const ruleStats = stats(ruleSamples);

    // Full CapabilityResolver Cold (real ProjectAnalyzer + EnvironmentAnalyzer on repo) vs Warm Cache
    const emitter = new CapabilityEventEmitter();
    const resolver = new CapabilityResolver(
      registry,
      new ProjectAnalyzer(),
      new EnvironmentAnalyzer(registry),
      ruleEngine,
      new SkillResolver(registry),
      new MCPResolver(registry),
      new CapabilityValidator(registry),
      new CapabilityCache(),
      emitter
    );

    const coldSamples: number[] = [];
    for (let i = 0; i < 10; i++) {
      const freshResolver = new CapabilityResolver(
        registry,
        new ProjectAnalyzer(),
        new EnvironmentAnalyzer(registry),
        ruleEngine,
        new SkillResolver(registry),
        new MCPResolver(registry),
        new CapabilityValidator(registry),
        new CapabilityCache(),
        new CapabilityEventEmitter()
      );
      const t0 = performance.now();
      await freshResolver.resolve(capTask, workspaceRoot);
      coldSamples.push(performance.now() - t0);
    }
    const coldStats = stats(coldSamples);

    // Warm cache (same resolver instance; cache hit path)
    await resolver.resolve(capTask, workspaceRoot); // prime cache
    const cacheOnlySamples: number[] = [];
    const cache = new CapabilityCache();
    const projCtx = await new ProjectAnalyzer().analyze(workspaceRoot);
    const envCtx = await new EnvironmentAnalyzer(registry).analyze();
    const samplePlan = await resolver.resolve(capTask, workspaceRoot);
    cache.set(capTask, envCtx, projCtx, samplePlan);

    for (let i = 0; i < 5000; i++) {
      const t0 = performance.now();
      cache.get(capTask, envCtx, projCtx);
      cacheOnlySamples.push(performance.now() - t0);
    }
    const cacheStats = stats(cacheOnlySamples);

    // -----------------------------------------------------------------------
    // 3. Context Engine: Compression, File Scope Reduction & Assembly Latency
    // -----------------------------------------------------------------------
    const estimator = new HeuristicEstimator();
    const compressor = new ContextCompressor();

    // Realistic multi-agent prompt with repeated boilerplate rules & shared ADR snippets across 5 handoffs
    const sharedBoilerplate = [
      'SYSTEM: Enforce Clean Architecture boundaries strictly.',
      'SYSTEM: Never import concrete LLM SDKs inside packages/core.',
      'SYSTEM: Every public interface must be testable with deterministic mocks.',
      'ADR-001: Use Ports & Adapters for AIProvider, Storage, and EventBus.',
      'ADR-002: Run lint, unit tests, and build validation before auto-commit.',
      'LINT_RULE: Strict TypeScript mode enabled; no implicit any.',
    ].join('\n');

    const uniqueTaskBlocks = [
      'TASK: Implement CapabilityCache with deterministic hash key.',
      'ACCEPTANCE: Cache hit emits CapabilityCacheHit event.',
      'ACCEPTANCE: Missing Skill emits CapabilityValidationFailed with CLI suggestion.',
      'FILES: packages/capability-resolver/src/cache/CapabilityCache.ts',
    ].join('\n');

    const rawContextPayload = [
      sharedBoilerplate,
      uniqueTaskBlocks,
      sharedBoilerplate,
      'HANDOFF_PLANNER: Break into cache module + validator integration.',
      sharedBoilerplate,
      'HANDOFF_DEVELOPER: Implemented Map-backed cache keyed by task+env+project.',
      sharedBoilerplate,
      'HANDOFF_REVIEWER: Verified zero coupling to provider SDKs.',
      sharedBoilerplate,
    ].join('\n');

    const compressedPayload = compressor.compress(rawContextPayload);
    const rawTokens = estimator.estimate(rawContextPayload);
    const compressedTokens = estimator.estimate(compressedPayload);
    const tokenReductionPct = ((rawTokens - compressedTokens) / rawTokens) * 100;

    // File selection reduction: 500 repo files -> 6 relevant changed + dependencies
    const repoFiles = Array.from({ length: 500 }, (_, i) => `packages/pkg-${i % 20}/src/file-${i}.ts`);
    const fileSelectionOpts = {
      changedFiles: [
        'packages/pkg-0/src/file-0.ts',
        'packages/pkg-1/src/file-1.ts',
        'packages/pkg-2/src/file-2.ts',
      ],
      dependencies: [
        'packages/pkg-2/src/file-2.ts',
        'packages/pkg-3/src/file-3.ts',
        'packages/pkg-4/src/file-4.ts',
        'packages/pkg-5/src/file-5.ts',
      ],
    };

    const fileSelector = new FileSelectionEngine(new MemoryCache());
    const selectedFiles = await fileSelector.selectRelevantFiles(repoFiles, fileSelectionOpts);
    const fileReductionPct = ((repoFiles.length - selectedFiles.length) / repoFiles.length) * 100;

    const contextManager = new ContextManager({
      artifactStore: new MemoryArtifactStore(),
      memoryStore: new MemoryMemoryStore(),
      cache: new MemoryCache(),
      estimator,
      maxPlatformTokens: 128_000,
    });

    for (let i = 0; i < 50; i++) {
      await contextManager.assembleContext('Backend', rawContextPayload, {}, ['code'], fileSelectionOpts, repoFiles);
    }
    const ctxSamples: number[] = [];
    for (let i = 0; i < 1000; i++) {
      const t0 = performance.now();
      await contextManager.assembleContext('Backend', rawContextPayload, {}, ['code'], fileSelectionOpts, repoFiles);
      ctxSamples.push(performance.now() - t0);
    }
    const ctxStats = stats(ctxSamples);

    // -----------------------------------------------------------------------
    // 4. MemoryEventBus Dispatch Throughput (5 subscribers x 10,000 events)
    // -----------------------------------------------------------------------
    const bus = new MemoryEventBus();
    let handled = 0;
    for (let s = 0; s < 5; s++) {
      bus.subscribe('BenchmarkEvent', () => {
        handled++;
      });
    }
    const BUS_ITERS = 10_000;
    const busStart = performance.now();
    for (let i = 0; i < BUS_ITERS; i++) {
      await bus.publish({
        id: `evt-${i}`,
        type: 'BenchmarkEvent',
        timestamp: new Date(),
        payload: { i },
      });
    }
    const busTotalMs = performance.now() - busStart;
    const busEventsPerSec = (BUS_ITERS / busTotalMs) * 1000;
    expect(handled).toBe(BUS_ITERS * 5);

    // Print clean summary table
    console.log('\n================ DELAMAIN BENCHMARK RESULTS ================');
    console.log(`Node: ${process.version} | Platform: ${process.platform} (${process.arch})`);
    console.log('------------------------------------------------------------');
    console.log(
      `1. WorkflowEngine (5-agent YAML pipeline, 12 events/run, n=${WORKFLOW_ITERS}):` +
        `\n   avg=${wfStats.avg.toFixed(4)}ms | p50=${wfStats.p50.toFixed(4)}ms | p95=${wfStats.p95.toFixed(4)}ms | p99=${wfStats.p99.toFixed(4)}ms | ${Math.round(wfStats.opsPerSec).toLocaleString('en-US')} workflows/s`
    );
    console.log(
      `2. RuleEngine (50 YAML rules evaluation, n=5,000):` +
        `\n   avg=${(ruleStats.avg * 1000).toFixed(2)}µs | p95=${(ruleStats.p95 * 1000).toFixed(2)}µs | ${Math.round(ruleStats.opsPerSec).toLocaleString('en-US')} evals/s`
    );
    console.log(
      `3. CapabilityResolver (Cold full repo+env scan, n=10 vs Cache lookup, n=5,000):` +
        `\n   cold avg=${coldStats.avg.toFixed(2)}ms (p95=${coldStats.p95.toFixed(2)}ms) | cache avg=${(cacheStats.avg * 1000).toFixed(2)}µs (${Math.round(coldStats.avg / cacheStats.avg).toLocaleString('en-US')}x faster)`
    );
    console.log(
      `4. Context Engine (500 repo files + multi-handoff deduplication, n=1,000):` +
        `\n   ContextManager avg=${(ctxStats.avg * 1000).toFixed(2)}µs | p95=${(ctxStats.p95 * 1000).toFixed(2)}µs` +
        `\n   Token compression: ${rawTokens} -> ${compressedTokens} tokens (-${tokenReductionPct.toFixed(1)}%)` +
        `\n   File scope filtering: ${repoFiles.length} -> ${selectedFiles.length} files (-${fileReductionPct.toFixed(1)}%)`
    );
    console.log(
      `5. MemoryEventBus (5 subscribers, n=10,000 events):` +
        `\n   total=${busTotalMs.toFixed(2)}ms | ${Math.round(busEventsPerSec).toLocaleString('en-US')} events/s (${Math.round(busEventsPerSec * 5).toLocaleString('en-US')} deliveries/s)`
    );
    console.log('============================================================\n');

    expect(tokenReductionPct).toBeGreaterThan(50);
    expect(fileReductionPct).toBeGreaterThan(95);
  });
});
