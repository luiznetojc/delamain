import { ArtifactStore } from '../interfaces';

export class MemoryArtifactStore implements ArtifactStore {
  private store: Map<string, string> = new Map();

  async saveArtifact(id: string, content: string): Promise<void> {
    this.store.set(id, content);
  }

  async getArtifact(id: string): Promise<string | null> {
    return this.store.get(id) || null;
  }

  async deleteArtifact(id: string): Promise<void> {
    this.store.delete(id);
  }
}
