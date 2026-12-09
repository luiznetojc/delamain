import { create } from 'zustand';
import {
  AgentFinishedPayload,
  AgentPayload,
  LogPayload,
  TaskCompletedPayload,
  TaskFailedPayload,
  TaskPayload,
  WorkflowFinishedPayload,
  WorkflowStartedPayload,
} from '../events/types.js';

export interface PipelineState {
  // General Info
  projectName: string;
  workflowId: string;
  provider: string;
  branch: string;
  status: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED';
  startTime: number | null;
  endTime: number | null;

  // Metrics
  totalTokens: number;
  estimatedCost: number;
  memoryUsage: number; // in MB

  // Entities
  agents: Record<string, AgentPayload & { status: 'RUNNING' | 'FINISHED'; durationMs?: number; taskCount?: number }>;
  tasks: Record<string, TaskPayload & { status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'; durationMs?: number; error?: string }>;
  logs: LogPayload[];
  timeline: { timestamp: number; message: string }[];

  // Active Context
  currentAgentId: string | null;
  currentTaskId: string | null;
  buildStatus: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED';
  testStatus: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED';

  // Actions
  startWorkflow: (payload: WorkflowStartedPayload) => void;
  finishWorkflow: (payload: WorkflowFinishedPayload) => void;
  startTask: (payload: TaskPayload) => void;
  completeTask: (payload: TaskCompletedPayload) => void;
  failTask: (payload: TaskFailedPayload) => void;
  startAgent: (payload: AgentPayload) => void;
  finishAgent: (payload: AgentFinishedPayload) => void;
  addLog: (payload: LogPayload) => void;
  addTimelineEvent: (message: string) => void;
  updateMetrics: (tokens: number, cost?: number) => void;
  setBuildStatus: (status: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED') => void;
  setTestStatus: (status: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED') => void;
  updateMemoryUsage: (mb: number) => void;
}

export const usePipelineStore = create<PipelineState>((set) => ({
  projectName: '-',
  workflowId: '-',
  provider: '-',
  branch: '-',
  status: 'IDLE',
  startTime: null,
  endTime: null,

  totalTokens: 0,
  estimatedCost: 0,
  memoryUsage: 0,

  agents: {},
  tasks: {},
  logs: [],
  timeline: [],

  currentAgentId: null,
  currentTaskId: null,
  buildStatus: 'IDLE',
  testStatus: 'IDLE',

  startWorkflow: (payload) =>
    set({
      projectName: payload.projectName,
      workflowId: payload.workflowId,
      provider: payload.provider,
      branch: payload.branch,
      status: 'RUNNING',
      startTime: payload.timestamp,
      endTime: null,
      agents: {},
      tasks: {},
      logs: [],
      timeline: [{ timestamp: payload.timestamp, message: `Workflow ${payload.workflowId} Started` }],
      currentAgentId: null,
      currentTaskId: null,
    }),

  finishWorkflow: (payload) =>
    set((state) => ({
      status: payload.status,
      endTime: state.startTime ? state.startTime + payload.durationMs : Date.now(),
      totalTokens: payload.totalTokens,
      estimatedCost: payload.estimatedCost,
    })),

  startTask: (payload) =>
    set((state) => ({
      tasks: {
        ...state.tasks,
        [payload.taskId]: { ...payload, status: 'RUNNING' },
      },
      currentTaskId: payload.taskId,
    })),

  completeTask: (payload) =>
    set((state) => ({
      tasks: {
        ...state.tasks,
        [payload.taskId]: {
          ...state.tasks[payload.taskId],
          status: 'COMPLETED',
          durationMs: payload.durationMs,
        },
      },
      currentTaskId: state.currentTaskId === payload.taskId ? null : state.currentTaskId,
    })),

  failTask: (payload) =>
    set((state) => ({
      tasks: {
        ...state.tasks,
        [payload.taskId]: {
          ...state.tasks[payload.taskId],
          status: 'FAILED',
          durationMs: payload.durationMs,
          error: payload.error,
        },
      },
      currentTaskId: state.currentTaskId === payload.taskId ? null : state.currentTaskId,
    })),

  startAgent: (payload) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [payload.agentId]: { ...payload, status: 'RUNNING' },
      },
      currentAgentId: payload.agentId,
    })),

  finishAgent: (payload) =>
    set((state) => ({
      agents: {
        ...state.agents,
        [payload.agentId]: {
          ...state.agents[payload.agentId],
          status: 'FINISHED',
          durationMs: payload.durationMs,
          taskCount: payload.taskCount,
        },
      },
      currentAgentId: state.currentAgentId === payload.agentId ? null : state.currentAgentId,
    })),

  addLog: (payload) =>
    set((state) => {
      const newLogs = [...state.logs, payload];
      if (newLogs.length > 500) newLogs.shift(); // keep max 500 logs in memory
      return { logs: newLogs };
    }),

  addTimelineEvent: (message) =>
    set((state) => {
      const newTimeline = [...state.timeline, { timestamp: Date.now(), message }];
      if (newTimeline.length > 50) newTimeline.shift();
      return { timeline: newTimeline };
    }),

  updateMetrics: (tokens, cost) =>
    set((state) => ({
      totalTokens: state.totalTokens + tokens,
      estimatedCost: cost !== undefined ? cost : state.estimatedCost,
    })),

  setBuildStatus: (status) => set({ buildStatus: status }),
  setTestStatus: (status) => set({ testStatus: status }),
  updateMemoryUsage: (mb) => set({ memoryUsage: mb }),
}));
