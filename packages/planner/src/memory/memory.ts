import { PlanningMemory, PlanningMemoryData } from '../types';
import fs from 'fs/promises';
import path from 'path';

export class FileSystemPlanningMemory implements PlanningMemory {
  private baseDir: string;

  constructor(workspaceRoot: string) {
    this.baseDir = path.join(workspaceRoot, '.ai-platform', 'planning');
  }

  async init(): Promise<void> {
    await fs.mkdir(this.baseDir, { recursive: true });
  }

  private get memoryFile(): string {
    return path.join(this.baseDir, 'memory.json');
  }

  async save(data: PlanningMemoryData): Promise<void> {
    await this.init();
    
    let existingData: PlanningMemoryData = { featuresPlanned: [], tasksCreated: [], tasksAltered: [], tasksCompleted: [] };
    
    try {
      const existing = await this.load();
      if (existing) {
        existingData = existing;
      }
    } catch (e) {
      // file might not exist yet
    }

    // Merge logic (simplistic for now)
    const mergedData: PlanningMemoryData = {
      featuresPlanned: [...new Set([...existingData.featuresPlanned, ...data.featuresPlanned])],
      tasksCreated: [...new Set([...existingData.tasksCreated, ...data.tasksCreated])],
      tasksAltered: [...new Set([...existingData.tasksAltered, ...data.tasksAltered])],
      tasksCompleted: [...new Set([...existingData.tasksCompleted, ...data.tasksCompleted])],
    };

    await fs.writeFile(this.memoryFile, JSON.stringify(mergedData, null, 2), 'utf-8');
  }

  async load(): Promise<PlanningMemoryData | null> {
    try {
      const content = await fs.readFile(this.memoryFile, 'utf-8');
      return JSON.parse(content) as PlanningMemoryData;
    } catch (e: any) {
      if (e.code === 'ENOENT') return null;
      throw e;
    }
  }
}
