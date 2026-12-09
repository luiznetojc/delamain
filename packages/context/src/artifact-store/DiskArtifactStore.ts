import { ArtifactStore } from '../interfaces';
import * as fs from 'fs/promises';
import * as path from 'path';

export class DiskArtifactStore implements ArtifactStore {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  private getFilePath(id: string): string {
    // Basic sanitization to prevent directory traversal
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.basePath, `${safeId}.artifact`);
  }

  async saveArtifact(id: string, content: string): Promise<void> {
    await fs.mkdir(this.basePath, { recursive: true });
    await fs.writeFile(this.getFilePath(id), content, 'utf-8');
  }

  async getArtifact(id: string): Promise<string | null> {
    try {
      return await fs.readFile(this.getFilePath(id), 'utf-8');
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async deleteArtifact(id: string): Promise<void> {
    try {
      await fs.unlink(this.getFilePath(id));
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }
}
