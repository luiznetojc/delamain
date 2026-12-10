import { Task, Roadmap } from '../types';
import { Graph } from 'graph-data-structure';

export class PlanValidator {
  static validateTasks(tasks: Task[]): string[] {
    const errors: string[] = [];
    const taskIds = new Set(tasks.map(t => t.id));

    for (const task of tasks) {
      if (!task.title) errors.push(`Task ${task.id} is missing a title.`);
      if (!task.priority) errors.push(`Task ${task.id} is missing a priority.`);
      
      // Validate dependencies exist
      for (const dep of task.dependencies) {
        if (!taskIds.has(dep)) {
          errors.push(`Task ${task.id} depends on non-existent task ${dep}.`);
        }
      }
    }

    // Validate DAG
    const graph = Graph();
    tasks.forEach(t => graph.addNode(t.id));
    tasks.forEach(t => t.dependencies.forEach(d => graph.addEdge(d, t.id)));
    
    try {
      graph.topologicalSort();
    } catch (e: any) {
      errors.push(`Circular dependency detected: ${e.message}`);
    }

    return errors;
  }

  static validateRoadmap(roadmap: Roadmap, tasks: Task[]): string[] {
    const errors: string[] = [];
    const roadmapTaskIds = new Set(roadmap.sprints.flatMap(s => s.tasks));
    
    for (const task of tasks) {
      if (!roadmapTaskIds.has(task.id)) {
        errors.push(`Task ${task.id} is not assigned to any sprint in the roadmap.`);
      }
    }

    return errors;
  }
}
