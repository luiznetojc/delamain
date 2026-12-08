export type EventType =
  | 'WorkflowStarted'
  | 'WorkflowFinished'
  | 'TaskStarted'
  | 'TaskCompleted'
  | 'TaskFailed'
  | 'AgentStarted'
  | 'AgentFinished'
  | 'ProviderConnected'
  | 'ProviderDisconnected'
  | 'BuildStarted'
  | 'BuildFinished'
  | 'TestsStarted'
  | 'TestsFinished'
  | 'CommitStarted'
  | 'CommitFinished'
  | 'ContextBuilt'
  | 'PromptGenerated'
  | 'ValidationFailed'
  | 'RetryStarted'
  | 'RetryFinished'
  | 'LogEmitted';

export interface WorkflowStartedPayload {
  workflowId: string;
  projectName: string;
  provider: string;
  branch: string;
  timestamp: number;
}

export interface WorkflowFinishedPayload {
  workflowId: string;
  durationMs: number;
  totalTokens: number;
  estimatedCost: number;
  status: 'SUCCESS' | 'FAILED';
}

export interface TaskPayload {
  taskId: string;
  title: string;
  agentType: string;
  timestamp: number;
}

export interface TaskCompletedPayload extends TaskPayload {
  durationMs: number;
}

export interface TaskFailedPayload extends TaskPayload {
  error: string;
  durationMs: number;
}

export interface AgentPayload {
  agentId: string;
  type: string; // Planner, Developer, Reviewer, etc
  provider: string;
  timestamp: number;
}

export interface AgentFinishedPayload extends AgentPayload {
  durationMs: number;
  taskCount: number;
}

export interface LogPayload {
  level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' | 'DEBUG' | 'TRACE';
  message: string;
  timestamp: number;
  context?: string;
}

export interface EventPayloadMap {
  WorkflowStarted: WorkflowStartedPayload;
  WorkflowFinished: WorkflowFinishedPayload;
  TaskStarted: TaskPayload;
  TaskCompleted: TaskCompletedPayload;
  TaskFailed: TaskFailedPayload;
  AgentStarted: AgentPayload;
  AgentFinished: AgentFinishedPayload;
  ProviderConnected: { provider: string; timestamp: number };
  ProviderDisconnected: { provider: string; timestamp: number };
  BuildStarted: { timestamp: number };
  BuildFinished: { success: boolean; durationMs: number; timestamp: number };
  TestsStarted: { timestamp: number };
  TestsFinished: { success: boolean; durationMs: number; timestamp: number };
  CommitStarted: { timestamp: number };
  CommitFinished: { hash: string; timestamp: number };
  ContextBuilt: { tokens: number; timestamp: number };
  PromptGenerated: { tokens: number; timestamp: number };
  ValidationFailed: { reason: string; timestamp: number };
  RetryStarted: { attempt: number; timestamp: number };
  RetryFinished: { success: boolean; timestamp: number };
  LogEmitted: LogPayload;
}
