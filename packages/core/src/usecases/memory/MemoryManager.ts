import { Storage } from '../../domain/interfaces/Storage.js';

export class MemoryManager {
  constructor(private storage: Storage) {}

  async loadMemory(projectId: string, filename: string): Promise<string> {
    const data = await this.storage.load<string>(`memory:${projectId}:${filename}`);
    return data || '';
  }

  async saveMemory(projectId: string, filename: string, content: string): Promise<void> {
    await this.storage.save(`memory:${projectId}:${filename}`, content);
  }

  async appendMemory(projectId: string, filename: string, appendContent: string): Promise<void> {
    const current = await this.loadMemory(projectId, filename);
    const updated = current ? `${current}\n${appendContent}` : appendContent;
    await this.saveMemory(projectId, filename, updated);
  }
}
