export const ACCEPTANCE_CRITERIA_PROMPT = `
You are a QA Engineer and Software Architect writing acceptance criteria for a specific task.

Task Details:
Title: {{title}}
Objective: {{objective}}
Description: {{description}}

Feature Context:
{{context}}

Generate a list of clear, testable acceptance criteria for this task.
Include standard criteria like "Build passing", "Tests passing", "No warnings" as well as specific criteria for the task.

Return your response strictly in JSON format matching the following schema:
{
  "criteria": ["Criterion 1", "Criterion 2"]
}
`;
