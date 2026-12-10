export const PRIORITY_ENGINE_PROMPT = `
You are an expert Software Architect assigning priorities to a list of tasks.
Available Priorities: "Muito Alta", "Alta", "Média", "Baixa".

Tasks with many dependents should have higher priority.
Core domain tasks should have higher priority than optional features.

Given the following tasks with their dependencies, determine their priority and provide a brief justification.

Tasks:
{{tasks}}

Return your response strictly in JSON format matching the following schema:
{
  "priorities": [
    {
      "taskId": "TASK-001",
      "priority": "Alta",
      "justification": "Required for authentication flow."
    }
  ]
}
`;
