import { PlanningEngine } from './engine';
import { DefaultFeatureAnalyzer } from './feature-analyzer/analyzer';
import { DefaultEpicGenerator } from './epic-generator/generator';
import { DefaultTaskGenerator } from './task-generator/generator';
import { DefaultDependencyResolver } from './dependency-resolver/resolver';
import { DefaultPriorityEngine } from './priority-engine/engine';
import { DefaultScheduler } from './scheduler/scheduler';
import { DefaultAcceptanceCriteriaGenerator } from './acceptance-criteria/generator';
import { DefaultRoadmapGenerator } from './roadmap/generator';
import { FileSystemPlanningMemory } from './memory/memory';
import { LLMClient } from './types';

export function createPlanningEngine(workspaceRoot: string, llmClient: LLMClient): PlanningEngine {
  return new PlanningEngine({
    workspaceRoot,
    featureAnalyzer: new DefaultFeatureAnalyzer(llmClient),
    epicGenerator: new DefaultEpicGenerator(llmClient),
    taskGenerator: new DefaultTaskGenerator(llmClient),
    dependencyResolver: new DefaultDependencyResolver(llmClient),
    priorityEngine: new DefaultPriorityEngine(llmClient),
    scheduler: new DefaultScheduler(),
    acceptanceCriteriaGenerator: new DefaultAcceptanceCriteriaGenerator(llmClient),
    roadmapGenerator: new DefaultRoadmapGenerator(),
    memory: new FileSystemPlanningMemory(workspaceRoot),
  });
}
