import { ContextCache } from '../interfaces';
import * as fs from 'fs/promises';
import * as path from 'path';

export class DiskCache implements ContextCache {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  private getFilePath(key: string): string {
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.basePath, `${safeKey}.cache.json`);
  }

  async setCache(key: string, data: any): Promise<void> {
    await fs.mkdir(this.basePath, { recursive: true });
    await fs.writeFile(this.getFilePath(key), JSON.stringify(data), 'utf-8');
  }

  async getCache(key: string): Promise<any | null> {
    try {
      const content = await fs.readFile(this.getFilePath(key), 'utf-8');
      return JSON.parse(content);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async invalidate(key: string): Promise<void> {
    try {
      await fs.unlink(this.getFilePath(key));
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
