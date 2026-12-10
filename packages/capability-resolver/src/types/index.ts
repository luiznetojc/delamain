export interface Task {
  id: string;
  description: string;
  tags: string[];
  priority: string;
  agent: string;
  workflow: string;
  type: string;
  project?: string;
  language?: string;
  framework?: string;
  architecture?: string;
  context?: Record<string, any>;
}

export interface Skill {
  name: string;
  description?: string;
  version?: string;
  dependencies?: string[];
}

export interface MCP {
  name: string;
  description?: string;
  version?: string;
}

export interface ProjectContext {
  framework?: string;
  language?: string;
  database?: string;
  architecture?: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  hasDockerfile: boolean;
  hasReadme: boolean;
  structure: string[];
  summary: string;
}

export interface EnvironmentContext {
  os: string;
  nodeVersion: string;
  framework?: string;
  database?: string;
  hasDocker: boolean;
  hasGit: boolean;
  installedTools: string[];
  availableMCPs: string[];
  installedSkills: string[];
}

export interface RuleMatch {
  language?: string;
  tags?: string[];
  framework?: string;
  architecture?: string;
}

export interface Rule {
  name: string;
  match: RuleMatch;
  skills: string[];
  mcps: string[];
}

export interface CapabilityPlan {
  task: Pick<Task, 'id' | 'agent' | 'workflow'>;
  skills: string[];
  mcps: string[];
  tools: string[]; // specific tools from mcps if needed
  strategies: string[];
  loadOrder: string[];
  justification: string;
}

export type CapabilityEventMap = {
  CapabilityResolved: { taskId: string; plan: CapabilityPlan; timeMs: number };
  SkillSelected: { taskId: string; skill: string; reason: string };
  MCPSelected: { taskId: string; mcp: string; reason: string };
  CapabilityValidationFailed: { taskId: string; errors: string[] };
  CapabilityCacheHit: { taskId: string; plan: CapabilityPlan };
  CapabilityCacheMiss: { taskId: string };
  CapabilityPlanGenerated: { taskId: string; plan: CapabilityPlan };
};
