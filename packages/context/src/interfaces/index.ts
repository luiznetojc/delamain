export interface ArtifactStore {
  saveArtifact(id: string, content: string): Promise<void>;
  getArtifact(id: string): Promise<string | null>;
  deleteArtifact(id: string): Promise<void>;
}

export interface MemoryStore {
  // L1: Immediate, L2: Execution, L3: Project, L4: Persistent
  saveMemory(level: 'L1' | 'L2' | 'L3' | 'L4', key: string, value: any): Promise<void>;
  getMemory(level: 'L1' | 'L2' | 'L3' | 'L4', key: string): Promise<any | null>;
  deleteMemory(level: 'L1' | 'L2' | 'L3' | 'L4', key: string): Promise<void>;
}

export interface ContextCache {
  setCache(key: string, data: any): Promise<void>;
  getCache(key: string): Promise<any | null>;
  invalidate(key: string): Promise<void>;
}

export interface TokenEstimator {
  estimate(text: string): number;
}
