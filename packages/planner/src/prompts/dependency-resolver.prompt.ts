export const DEPENDENCY_RESOLVER_PROMPT = `
You are an expert Software Architect determining the execution order and dependencies of a list of tasks.

Given the following tasks, figure out which tasks must be completed BEFORE another task can start.
Ensure there are no circular dependencies.

Tasks:
{{tasks}}

Return your response strictly in JSON format matching the following schema:
{
  "dependencies": [
    {
      "taskId": "TASK-002",
      "dependsOn": ["TASK-001"]
    }
  ]
}
`;
