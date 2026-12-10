import { describe, it, expect } from 'vitest';
import {
  ContextManager,
  BudgetManager,
  ContextCompressor,
  FileSelectionEngine,
  MemoryArtifactStore,
  MemoryMemoryStore,
  MemoryCache,
  HeuristicEstimator,
} from '../packages/context/src/index';

describe('Context Engine (Budgeting, Compression & Telemetry)', () => {
  it('allocates per-role token budgets with 10% emergency reserve', () => {
    const estimator = new HeuristicEstimator();
    const budgetManager = new BudgetManager(estimator, 100_000);

    const backendBudget = budgetManager.calculateBudget('Backend');
    // Backend gets 35% of 100k = 35,000; 10% reserve = 3,500; usable = 31,500
    expect(backendBudget.emergencyTokens).toBe(3500);
    expect(backendBudget.maxTokens).toBe(31500);

    const plannerBudget = budgetManager.calculateBudget('Planner');
    // Planner gets 15% of 100k = 15,000; 10% reserve = 1,500; usable = 13,500
    expect(plannerBudget.emergencyTokens).toBe(1500);
    expect(plannerBudget.maxTokens).toBe(13500);
  });

  it('deduplicates repeated context lines via ContextCompressor and reduces token count', () => {
    const compressor = new ContextCompressor();
    const estimator = new HeuristicEstimator();

    const repeatedLines = [
      'Rule: Always follow Clean Architecture boundaries.',
      'Rule: Never couple Core domain models to LLM providers.',
      'Context: Project uses TypeScript strict mode and Vitest.',
    ];
    const noisyPrompt = Array.from({ length: 12 }, () => repeatedLines.join('\n')).join('\n');

    const compressed = compressor.compress(noisyPrompt);
    const rawTokens = estimator.estimate(noisyPrompt);
    const compressedTokens = estimator.estimate(compressed);

    expect(compressedTokens).toBeLessThan(rawTokens);
    expect(compressed.split('\n').filter((l) => l.trim().length > 0)).toHaveLength(3);
  });

  it('selects only relevant changed and dependency files and records telemetry', async () => {
    const manager = new ContextManager({
      artifactStore: new MemoryArtifactStore(),
      memoryStore: new MemoryMemoryStore(),
      cache: new MemoryCache(),
      estimator: new HeuristicEstimator(),
      maxPlatformTokens: 128_000,
    });

    const availableFiles = Array.from({ length: 200 }, (_, i) => `packages/module-${i}/src/index.ts`);
    const { context, telemetry } = await manager.assembleContext(
      'Architect',
      'Design decoupled provider layer\nDesign decoupled provider layer',
      { target: 'providers' },
      ['ADR.md'],
      {
        changedFiles: ['packages/module-0/src/index.ts', 'packages/module-1/src/index.ts'],
        dependencies: ['packages/module-2/src/index.ts'],
      },
      availableFiles
    );

    expect(context.objective).toBe('Design decoupled provider layer');
    expect(telemetry.filesLoaded).toBe(3);
    expect(telemetry.compressionApplied).toBe(true);
    expect(telemetry.tokensSent).toBeGreaterThan(0);
    expect(telemetry.executionTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('FileSelectionEngine deduplicates overlapping changedFiles and dependencies', async () => {
    const engine = new FileSelectionEngine(new MemoryCache());
    const files = await engine.selectRelevantFiles(['a.ts', 'b.ts', 'c.ts'], {
      changedFiles: ['a.ts', 'b.ts'],
      dependencies: ['b.ts', 'c.ts'],
    });
    expect(files).toEqual(['a.ts', 'b.ts', 'c.ts']);
  });
});
