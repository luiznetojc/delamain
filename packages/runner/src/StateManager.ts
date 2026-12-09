import * as fs from 'fs';
import * as path from 'path';

export class StateManager {
  private baseDir: string;

  constructor(workspaceRoot: string) {
    this.baseDir = path.join(workspaceRoot, '.ai-platform');
  }

  private getPath(status: 'backlog' | 'running' | 'done' | 'failed' | 'review', filename: string): string {
    return path.join(this.baseDir, status, filename);
  }

  async createTask(status: 'backlog', filename: string, content: string): Promise<void> {
    const dir = path.join(this.baseDir, status);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(path.join(dir, filename), content, 'utf8');
  }

  async getNextTask(): Promise<string | null> {
    const backlogDir = path.join(this.baseDir, 'backlog');
    if (!fs.existsSync(backlogDir)) return null;

    const files = fs.readdirSync(backlogDir).filter(f => f.endsWith('.md') && f !== 'BACKLOG.md');
    if (files.length === 0) return null;

    // Sorting to get the highest priority (assuming naming convention or just alphabetically for now)
    files.sort();
    return files[0];
  }

  async moveTask(filename: string, from: 'backlog' | 'running' | 'failed' | 'review', to: 'running' | 'done' | 'failed' | 'review'): Promise<void> {
    const fromPath = this.getPath(from, filename);
    const toPath = this.getPath(to, filename);

    if (fs.existsSync(fromPath)) {
      if (!fs.existsSync(path.dirname(toPath))) {
        fs.mkdirSync(path.dirname(toPath), { recursive: true });
      }
      fs.renameSync(fromPath, toPath);
    } else {
      throw new Error(`Task file ${filename} not found in ${from}`);
    }
  }

  async readTask(filename: string, status: 'backlog' | 'running' | 'done' | 'failed' | 'review'): Promise<string> {
    const filepath = this.getPath(status, filename);
    if (!fs.existsSync(filepath)) {
      throw new Error(`Task file ${filename} not found in ${status}`);
    }
    return fs.readFileSync(filepath, 'utf8');
  }
}
