import { Scheduler, Task } from '../types';
import { Graph } from 'graph-data-structure';

export class DefaultScheduler implements Scheduler {
  schedule(tasks: Task[]): Task[] {
    const graph = Graph();
    
    // Add all nodes
    for (const task of tasks) {
      graph.addNode(task.id);
    }

    // Add dependencies
    for (const task of tasks) {
      for (const dep of task.dependencies) {
        // dep must finish before task
        graph.addEdge(dep, task.id);
      }
    }

    // Topological sort returns ordered IDs
    const orderedIds = graph.topologicalSort();
    
    // Map back to Task objects
    const taskMap = new Map(tasks.map(t => [t.id, t]));
    return orderedIds.map(id => taskMap.get(id)!).filter(Boolean);
  }
}
