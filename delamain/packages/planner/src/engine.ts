import { 
  PlanningContext, 
  FeatureAnalyzer, 
  EpicGenerator, 
  TaskGenerator, 
  DependencyResolver, 
  PriorityEngine, 
  Scheduler, 
  AcceptanceCriteriaGenerator, 
  RoadmapGenerator,
  PlanningMemory,
  Task,
  Epic,
  Roadmap
} from './types';
import { PlanValidator } from './validators';
import fs from 'fs/promises';
import path from 'path';

export interface PlanningEngineConfig {
  featureAnalyzer: FeatureAnalyzer;
  epicGenerator: EpicGenerator;
  taskGenerator: TaskGenerator;
  dependencyResolver: DependencyResolver;
  priorityEngine: PriorityEngine;
  scheduler: Scheduler;
  acceptanceCriteriaGenerator: AcceptanceCriteriaGenerator;
  roadmapGenerator: RoadmapGenerator;
  memory: PlanningMemory;
  workspaceRoot: string;
}

export class PlanningEngine {
  constructor(private config: PlanningEngineConfig) {}

  async planFeature(context: PlanningContext): Promise<{ epics: Epic[], tasks: Task[], roadmap: Roadmap }> {
    if (context.onProgress) context.onProgress('Analisando a funcionalidade (Feature Analyzer)...');
    const analysis = await this.config.featureAnalyzer.analyze(context);

    if (context.onProgress) context.onProgress('Gerando os Épicos (Epic Generator)...');
    const epics = await this.config.epicGenerator.generate(context, analysis);

    if (context.onProgress) context.onProgress('Gerando as Tarefas (Task Generator)...');
    let allTasks: Task[] = [];
    for (const epic of epics) {
      const tasks = await this.config.taskGenerator.generate(epic, context, analysis);
      allTasks.push(...tasks);
    }

    if (context.onProgress) context.onProgress('Descobrindo Dependências entre Tarefas (Dependency Resolver)...');
    allTasks = await this.config.dependencyResolver.resolve(allTasks);

    if (context.onProgress) context.onProgress('Definindo Prioridades (Priority Engine)...');
    allTasks = await this.config.priorityEngine.assignPriorities(allTasks);

    if (context.onProgress) context.onProgress('Gerando Critérios de Aceitação (Acceptance Criteria)...');
    for (const task of allTasks) {
      task.acceptanceCriteria = await this.config.acceptanceCriteriaGenerator.generate(task, context);
    }

    if (context.onProgress) context.onProgress('Ordenando Execução (Scheduler)...');
    allTasks = this.config.scheduler.schedule(allTasks);

    if (context.onProgress) context.onProgress('Gerando Roadmap (Roadmap Generator)...');
    const roadmap = this.config.roadmapGenerator.generate(allTasks);

    if (context.onProgress) context.onProgress('Validando o Plano (Validator)...');
    const validationErrors = [
      ...PlanValidator.validateTasks(allTasks),
      ...PlanValidator.validateRoadmap(roadmap, allTasks)
    ];

    if (validationErrors.length > 0) {
      throw new Error(`Plan validation failed: \n${validationErrors.join('\n')}`);
    }

    if (context.onProgress) context.onProgress('Salvando Artefatos e Memória do Backlog...');
    await this.saveArtifacts(context, epics, allTasks, roadmap);
    await this.config.memory.save({
      featuresPlanned: [context.title],
      tasksCreated: allTasks.map(t => t.id),
      tasksAltered: [],
      tasksCompleted: []
    });

    return { epics, tasks: allTasks, roadmap };
  }

  private async saveArtifacts(context: PlanningContext, epics: Epic[], tasks: Task[], roadmap: Roadmap) {
    const baseDir = path.join(this.config.workspaceRoot, '.ai-platform');
    const tasksDir = path.join(baseDir, 'tasks');
    const epicsDir = path.join(baseDir, 'epics');
    const roadmapsDir = path.join(baseDir, 'roadmaps');
    const backlogDir = path.join(baseDir, 'backlog');

    await fs.mkdir(tasksDir, { recursive: true });
    await fs.mkdir(epicsDir, { recursive: true });
    await fs.mkdir(roadmapsDir, { recursive: true });
    await fs.mkdir(backlogDir, { recursive: true });

    // Save Tasks
    for (const task of tasks) {
      const taskMd = `# ${task.id} - ${task.title}\n\n**Objetivo:** ${task.objective}\n**Prioridade:** ${task.priority} (${task.priorityJustification || ''})\n**Complexidade:** ${task.complexity}\n**Estimativa:** ${task.estimate}\n\n## Descrição\n${task.description}\n\n## Critérios de Aceitação\n${task.acceptanceCriteria.map(c => '- ' + c).join('\n')}\n\n## Dependências\n${task.dependencies.join(', ') || 'Nenhuma'}\n\n## Arquivos Possivelmente Afetados\n${task.affectedFiles.map(f => '- ' + f).join('\n')}\n\n## Informações de Execução\n* **Workflow:** ${task.workflow}\n* **Agente:** ${task.agent}\n* **Provider:** ${task.provider}\n\n## Observações\n${task.observations || 'Nenhuma'}\n\n## Checklist\n${task.checklist?.map(c => '- [ ] ' + c).join('\n') || ''}`;
      await fs.writeFile(path.join(backlogDir, `${task.id}.md`), taskMd, 'utf-8');
    }

    // Save Epics
    for (const epic of epics) {
      const epicMd = `# ${epic.id} - ${epic.title}\n\n${epic.description}\n\n## Features\n${epic.features.map(f => '- ' + f).join('\n')}`;
      await fs.writeFile(path.join(epicsDir, `${epic.id}.md`), epicMd, 'utf-8');
    }

    // Save Roadmap
    const roadmapMd = `# Roadmap\n\n${roadmap.sprints.map(s => `## ${s.sprint}\n${s.tasks.map(t => '- ' + t).join('\n')}`).join('\n\n')}`;
    await fs.writeFile(path.join(roadmapsDir, 'ROADMAP.md'), roadmapMd, 'utf-8');
    
    // Save Backlog Overview
    const backlogMd = `# Backlog\n\n${tasks.map(t => `* [${t.status || 'TODO'}] **${t.id}** - ${t.title} (${t.priority})`).join('\n')}`;
    await fs.writeFile(path.join(backlogDir, 'BACKLOG.md'), backlogMd, 'utf-8');
  }
}
