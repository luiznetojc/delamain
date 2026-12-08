export interface Task {
  id: string;
  projectId: string;
  agentId: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  result?: string;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  status: 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentContext {
  projectId: string;
  taskId: string;
  projectPath: string;
  relevantFiles: string[];
  recentDecisions: string;
  architecture: string;
}

export interface TaskResult {
  success: boolean;
  output?: string;
  error?: string;
  tokensUsed?: number;
}
