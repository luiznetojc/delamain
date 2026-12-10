export const FEATURE_ANALYZER_PROMPT = `
You are an expert Software Architect analyzing a new feature request.
Given the following feature details, analyze it and extract the requested information.

Feature Details:
Title: {{title}}
Description: {{description}}
Context: {{context}}
Objective: {{objective}}
Constraints: {{constraints}}

Please provide your analysis strictly in JSON format matching the following schema:
{
  "domain": "The core business domain (e.g., 'Authentication', 'Billing')",
  "affectedModules": ["module1", "module2"],
  "technologies": ["tech1", "tech2"],
  "risks": ["risk1", "risk2"],
  "integrations": ["integration1"],
  "impact": "High, Medium, or Low with brief justification"
}
`;
