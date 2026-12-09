import { ContextCache } from '../interfaces';

export class MemoryCache implements ContextCache {
  private cache: Map<string, any> = new Map();

  async setCache(key: string, data: any): Promise<void> {
    this.cache.set(key, data);
  }

  async getCache(key: string): Promise<any | null> {
    return this.cache.get(key) || null;
  }

  async invalidate(key: string): Promise<void> {
    this.cache.delete(key);
  }
}
