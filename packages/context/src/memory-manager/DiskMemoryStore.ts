import { MemoryStore } from '../interfaces';
import { MemoryLevel } from '../models';
import * as fs from 'fs/promises';
import * as path from 'path';

export class DiskMemoryStore implements MemoryStore {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  private getFilePath(level: MemoryLevel, key: string): string {
    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.basePath, level, `${safeKey}.json`);
  }

  async saveMemory(level: MemoryLevel, key: string, value: any): Promise<void> {
    const filePath = this.getFilePath(level, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(value, null, 2), 'utf-8');
  }

  async getMemory(level: MemoryLevel, key: string): Promise<any | null> {
    try {
      const data = await fs.readFile(this.getFilePath(level, key), 'utf-8');
      return JSON.parse(data);
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async deleteMemory(level: MemoryLevel, key: string): Promise<void> {
    try {
      await fs.unlink(this.getFilePath(level, key));
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
