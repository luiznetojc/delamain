import { RoadmapGenerator, Task, Roadmap, RoadmapItem } from '../types';

export class DefaultRoadmapGenerator implements RoadmapGenerator {
  generate(tasks: Task[]): Roadmap {
    // Simple heuristic: chunk tasks into sprints of max 5 tasks
    // For a more advanced version, this could sum estimates or ask the LLM.
    const sprints: RoadmapItem[] = [];
    const TASKS_PER_SPRINT = 5;

    for (let i = 0; i < tasks.length; i += TASKS_PER_SPRINT) {
      const chunk = tasks.slice(i, i + TASKS_PER_SPRINT);
      sprints.push({
        sprint: `Sprint ${Math.floor(i / TASKS_PER_SPRINT) + 1}`,
        tasks: chunk.map(t => t.id)
      });
    }

    return { sprints };
  }
}
