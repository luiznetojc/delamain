import { DependencyResolver, Task, LLMClient } from '../types';
import { DEPENDENCY_RESOLVER_PROMPT } from '../prompts/dependency-resolver.prompt';
import { Graph } from 'graph-data-structure';

export class DefaultDependencyResolver implements DependencyResolver {
  constructor(private llmClient: LLMClient) {}

  async resolve(tasks: Task[]): Promise<Task[]> {
    const tasksJson = JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, objective: t.objective })), null, 2);
    
    let prompt = DEPENDENCY_RESOLVER_PROMPT.replace('{{tasks}}', tasksJson);

    const schema = {
      type: 'object',
      properties: {
        dependencies: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              taskId: { type: 'string' },
              dependsOn: { type: 'array', items: { type: 'string' } }
            },
            required: ['taskId', 'dependsOn']
          }
        }
      },
      required: ['dependencies']
    };

    const result = await this.llmClient.generateJSON<{ dependencies: { taskId: string, dependsOn: string[] }[] }>(prompt, schema);
    
    // Apply dependencies to tasks
    const taskMap = new Map(tasks.map(t => [t.id, t]));
    for (const dep of result.dependencies) {
      const task = taskMap.get(dep.taskId);
      if (task) {
        task.dependencies = dep.dependsOn;
      }
    }

    // Validate DAG (Throws if circular dependency exists)
    this.buildDAG(tasks);

    return tasks;
  }

  buildDAG(tasks: Task[]) {
    const graph = Graph();
    
    for (const task of tasks) {
      graph.addNode(task.id);
    }

    for (const task of tasks) {
      for (const dep of task.dependencies) {
        graph.addEdge(dep, task.id); // Dependency -> Task
      }
    }

    // Calling topologicalSort will throw an Error if there is a cycle
    graph.topologicalSort();
    
    return graph;
  }
}
