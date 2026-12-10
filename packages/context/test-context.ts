import { 
  ContextManager, 
  MemoryArtifactStore, 
  MemoryMemoryStore, 
  MemoryCache, 
  HeuristicEstimator 
} from './src';

async function run() {
  console.log('--- Initializing ContextManager ---');
  const contextManager = new ContextManager({
    artifactStore: new MemoryArtifactStore(),
    memoryStore: new MemoryMemoryStore(),
    cache: new MemoryCache(),
    estimator: new HeuristicEstimator(),
    maxPlatformTokens: 100000 // 100k token limit platform-wide
  });

  const fileOptions = {
    changedFiles: ['packages/core/src/index.ts'],
    dependencies: ['packages/core/package.json']
  };

  const availableFiles = [
    'packages/core/src/index.ts',
    'packages/core/package.json',
    'packages/planner/src/Planner.ts',
    'README.md'
  ];

  console.log('--- Requesting Context for Architect Role ---');
  const { context, telemetry } = await contextManager.assembleContext(
    'Architect',
    'Design a scalable event-driven architecture using Redis PubSub',
    { previousDesign: 'Monolithic synchronous calls' },
    ['Architecture Diagram', 'ADR Document'],
    fileOptions,
    availableFiles
  );

  console.log('\n--- Final Context Object ---');
  console.log(JSON.stringify(context, null, 2));

  console.log('\n--- Telemetry Data ---');
  console.log(JSON.stringify(telemetry, null, 2));
}

run().catch(console.error);
