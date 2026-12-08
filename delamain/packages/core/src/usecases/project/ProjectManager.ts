import { Project } from '../../domain/models/index.js';
import { Storage } from '../../domain/interfaces/Storage.js';
import { EventBus } from '../../domain/interfaces/EventBus.js';
import * as crypto from 'crypto';

export class ProjectManager {
  constructor(
    private storage: Storage,
    private eventBus: EventBus
  ) {}

  async createProject(name: string, path: string): Promise<Project> {
    const project: Project = {
      id: crypto.randomUUID(),
      name,
      path,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await this.storage.save(`project:${project.id}`, project);
    
    await this.eventBus.publish({
      id: crypto.randomUUID(),
      type: 'ProjectCreated',
      timestamp: new Date(),
      payload: { project }
    });

    return project;
  }

  async getProject(id: string): Promise<Project | null> {
    return this.storage.load<Project>(`project:${id}`);
  }

  async listProjects(): Promise<Project[]> {
    const keys = await this.storage.list('project:');
    const projects: Project[] = [];
    
    for (const key of keys) {
      const p = await this.storage.load<Project>(key);
      if (p) projects.push(p);
    }
    
    return projects;
  }
}
