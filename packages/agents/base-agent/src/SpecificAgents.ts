import { BaseAgent } from './BaseAgent.js';

export class PlannerAgent extends BaseAgent {
  name = 'Planner';
  role = 'Project Planner';
  objective = 'Break down tasks into smaller, actionable sub-tasks and create a plan.';
  systemRules = 'You must output a structured plan. Do not write code. Think step-by-step.';
}

export class DeveloperAgent extends BaseAgent {
  name = 'Developer';
  role = 'Software Engineer';
  objective = 'Write high-quality, clean, and maintainable code based on the task description.';
  systemRules = 'You must write code. Follow Clean Architecture and SOLID principles. Output only the code and necessary explanations.';
}
