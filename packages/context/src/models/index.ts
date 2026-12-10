export type MemoryLevel = 'L1' | 'L2' | 'L3' | 'L4';

export interface ArtifactReference {
  id: string; // e.g., artifact://plan/001
  type: 'plan' | 'architecture' | 'diff' | 'tests' | string;
  metadata?: Record<string, any>;
}

export interface MemoryReference {
  id: string; // e.g., memory://architecture/current
  level: MemoryLevel;
}

export interface SharedReference {
  id: string; // e.g., shared://architecture/current
}

export interface CacheReference {
  id: string; // e.g., cache://userservice
}

export interface ContextBudget {
  maxTokens: number;
  reservedTokens: number;
  emergencyTokens: number;
  inputTokensUsed: number;
  outputTokensExpected: number;
  cacheTokensUsed: number;
}

export interface ContextTelemetryData {
  tokensSent: number;
  tokensSaved: number;
  filesLoaded: number;
  cacheHits: number;
  cacheMisses: number;
  compressionApplied: boolean;
  summarySize: number;
  executionTimeMs: number;
}

export interface ContextObject {
  objective: string;
  inputs: Record<string, any>;
  requiredOutputs: string[];
  artifacts: ArtifactReference[];
  memories: MemoryReference[];
  sharedReferences: SharedReference[];
  cachedFiles: CacheReference[];
}
