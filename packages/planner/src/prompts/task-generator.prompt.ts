export const TASK_GENERATOR_PROMPT = `
You are an expert Software Architect breaking down an Epic into actionable tasks.

Epic Details:
Title: {{epicTitle}}
Features: {{epicFeatures}}

Feature Request Context:
Title: {{title}}
Objective: {{objective}}

Analysis:
Domain: {{domain}}
Technologies: {{technologies}}

Available Options for Delegation:
Agents: {{availableAgents}}
Providers: {{availableProviders}}

Generate a concise list of cohesive tasks. 
Avoid micromanagement or splitting tasks excessively. Group related changes into a single task to keep the backlog manageable. Aim to generate the minimum number of tasks necessary (ideally 3-5 per Epic).

Return your response strictly in JSON format matching the following schema. For the 'agent' and 'provider' fields, intelligently select the most appropriate option from the available lists above based on the task's requirements.

{
  "tasks": [
    {
      "id": "TASK-001",
      "title": "Task title",
      "objective": "Task objective",
      "description": "Task description",
      "complexity": "Alta", // or Média, Baixa
      "estimate": "2 hours",
      "workflow": "Standard",
      "agent": "SelectedAgent",
      "provider": "SelectedProvider",
      "affectedFiles": ["src/index.ts"],
      "observations": "Optional observations",
      "checklist": ["Step 1", "Step 2"]
    }
  ]
}
`;
