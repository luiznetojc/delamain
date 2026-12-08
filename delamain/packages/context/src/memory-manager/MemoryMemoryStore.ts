import { MemoryStore } from '../interfaces';
import { MemoryLevel } from '../models';

export class MemoryMemoryStore implements MemoryStore {
  // Map of level -> Map of key -> value
  private stores: Record<MemoryLevel, Map<string, any>> = {
    L1: new Map(),
    L2: new Map(),
    L3: new Map(),
    L4: new Map()
  };

  async saveMemory(level: MemoryLevel, key: string, value: any): Promise<void> {
    this.stores[level].set(key, value);
  }

  async getMemory(level: MemoryLevel, key: string): Promise<any | null> {
    return this.stores[level].get(key) || null;
  }

  async deleteMemory(level: MemoryLevel, key: string): Promise<void> {
    this.stores[level].delete(key);
  }
}
