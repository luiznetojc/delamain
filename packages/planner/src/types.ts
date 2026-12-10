export type Priority = 'Muito Alta' | 'Alta' | 'Média' | 'Baixa';

export interface Task {
  id: string;
  title: string;
  objective: string;
  description: string;
  acceptanceCriteria: string[];
  dependencies: string[]; // Array of Task IDs
  priority: Priority;
  priorityJustification?: string;
  complexity: 'Alta' | 'Média' | 'Baixa';
  estimate: string; // e.g., "2 days", "4 hours"
  workflow: string;
  agent: string;
  provider: string;
  affectedFiles: string[];
  observations?: string;
  checklist?: string[];
  status?: 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE';
}

export interface Epic {
  id: string;
  title: string;
  description: string;
  features: string[]; // List of Feature Titles
}

export interface RoadmapItem {
  sprint: string;
  tasks: string[]; // List of Task IDs
}

export interface Roadmap {
  sprints: RoadmapItem[];
}

export interface PlanningContext {
  title: string;
  description: string;
  context: string;
  objective: string;
  constraints: string;
  availableAgents?: string[];
  availableProviders?: string[];
  onProgress?: (message: string) => void;
}

export interface FeatureAnalysisResult {
  domain: string;
  affectedModules: string[];
  technologies: string[];
  risks: string[];
  integrations: string[];
  impact: string;
}

export interface FeatureAnalyzer {
  analyze(context: PlanningContext): Promise<FeatureAnalysisResult>;
}

export interface EpicGenerator {
  generate(context: PlanningContext, analysis: FeatureAnalysisResult): Promise<Epic[]>;
}

export interface TaskGenerator {
  generate(epic: Epic, context: PlanningContext, analysis: FeatureAnalysisResult): Promise<Task[]>;
}

export interface DependencyResolver {
  resolve(tasks: Task[]): Promise<Task[]>; // Updates tasks with dependencies and returns ordered or throws on cycle
  buildDAG(tasks: Task[]): any;
}

export interface PriorityEngine {
  assignPriorities(tasks: Task[]): Promise<Task[]>;
}

export interface Scheduler {
  schedule(tasks: Task[]): Task[]; // Order for execution
}

export interface AcceptanceCriteriaGenerator {
  generate(task: Task, context: PlanningContext): Promise<string[]>;
}

export interface RoadmapGenerator {
  generate(tasks: Task[]): Roadmap;
}

export interface PlanningMemoryData {
  featuresPlanned: string[];
  tasksCreated: string[];
  tasksAltered: string[];
  tasksCompleted: string[];
}

export interface PlanningMemory {
  save(data: PlanningMemoryData): Promise<void>;
  load(): Promise<PlanningMemoryData | null>;
}

export interface LLMClient {
  generateText(prompt: string, systemPrompt?: string): Promise<string>;
  generateJSON<T>(prompt: string, schema: any, systemPrompt?: string): Promise<T>;
}

