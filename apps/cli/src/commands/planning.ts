import { Command } from 'commander';
import { 
  PlanningEngine, 
  DefaultFeatureAnalyzer, 
  DefaultEpicGenerator, 
  DefaultTaskGenerator, 
  DefaultDependencyResolver, 
  DefaultPriorityEngine, 
  DefaultScheduler, 
  DefaultAcceptanceCriteriaGenerator, 
  DefaultRoadmapGenerator, 
  FileSystemPlanningMemory,
  LLMClient
} from '@delamain/planner';
import path from 'path';

// Dummy LLM client for now, normally injected from providers package
class DummyLLMClient implements LLMClient {
  async generateText(prompt: string): Promise<string> {
    return 'Generated Text';
  }
  async generateJSON<T>(prompt: string, schema: any): Promise<T> {
    console.log('[LLM Mock] Generating JSON for schema...', schema.properties ? Object.keys(schema.properties) : schema);
    
    // Very basic mock responses to prevent the CLI from crashing if executed
    if (schema.properties?.domain) {
      return { domain: 'MockDomain', affectedModules: ['ModuleA'], technologies: ['TS'], risks: ['None'], integrations: [], impact: 'High' } as any;
    }
    if (schema.properties?.epics) {
      return { epics: [{ id: 'EPIC-01', title: 'Mock Epic', description: 'Desc', features: ['Feat 1'] }] } as any;
    }
    if (schema.properties?.tasks) {
      return { tasks: [{ id: 'TASK-01', title: 'Mock Task', objective: 'Obj', description: 'Desc', complexity: 'Baixa', estimate: '1d', workflow: 'Std', agent: 'Mock', provider: 'Mock', affectedFiles: [] }] } as any;
    }
    if (schema.properties?.dependencies) {
      return { dependencies: [] } as any;
    }
    if (schema.properties?.priorities) {
      return { priorities: [{ taskId: 'TASK-01', priority: 'Alta', justification: 'Because' }] } as any;
    }
    if (schema.properties?.criteria) {
      return { criteria: ['Passes'] } as any;
    }
    return {} as any;
  }
}

export const registerPlanningCommands = (program: Command) => {
  const workspaceRoot = process.cwd(); // Assume CLI runs from root or pass appropriately
  
  const llmClient = new DummyLLMClient();
  const engine = new PlanningEngine({
    featureAnalyzer: new DefaultFeatureAnalyzer(llmClient),
    epicGenerator: new DefaultEpicGenerator(llmClient),
    taskGenerator: new DefaultTaskGenerator(llmClient),
    dependencyResolver: new DefaultDependencyResolver(llmClient),
    priorityEngine: new DefaultPriorityEngine(llmClient),
    scheduler: new DefaultScheduler(),
    acceptanceCriteriaGenerator: new DefaultAcceptanceCriteriaGenerator(llmClient),
    roadmapGenerator: new DefaultRoadmapGenerator(),
    memory: new FileSystemPlanningMemory(workspaceRoot),
    workspaceRoot
  });

  program
    .command('feature')
    .description('Plan a new feature interactively')
    .option('-t, --title <title>', 'Feature title')
    .option('-d, --desc <description>', 'Feature description')
    .action(async (options) => {
      console.log('Planning feature...', options.title);
      // In a real CLI, we would prompt for missing fields here
      try {
        const result = await engine.planFeature({
          title: options.title || 'Dummy Title',
          description: options.desc || 'Dummy Desc',
          context: 'Dummy Context',
          objective: 'Dummy Objective',
          constraints: 'None'
        });
        console.log('Feature planned successfully! Check .ai-platform/');
      } catch (e: any) {
        console.error('Error planning feature:', e.message);
      }
    });

  program
    .command('backlog')
    .description('Show current backlog')
    .action(async () => {
      const memory = new FileSystemPlanningMemory(workspaceRoot);
      const data = await memory.load();
      if (!data) {
        console.log('No backlog found.');
        return;
      }
      console.log('--- BACKLOG ---');
      console.log('Tasks Created:', data.tasksCreated.join(', '));
      // Read BACKLOG.md for full details
    });

  program
    .command('dependencies')
    .description('Show task dependencies')
    .action(() => {
      console.log('Dependencies graph will be shown here (read from tasks).');
    });

  program
    .command('epics')
    .description('List epics')
    .action(() => {
      console.log('Epics list will be shown here.');
    });
};
