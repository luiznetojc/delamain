export const EPIC_GENERATOR_PROMPT = `
You are an expert Software Architect planning a new feature.
Given the Feature details and its analysis, group the required work into Epics and Features.

Feature Details:
Title: {{title}}
Description: {{description}}
Objective: {{objective}}

Analysis:
Domain: {{domain}}
Affected Modules: {{affectedModules}}
Technologies: {{technologies}}
Risks: {{risks}}
Integrations: {{integrations}}

Please generate a concise list of Epics required to complete this feature.
Keep the scope focused and avoid over-engineering. Generate only the essential Epics and minimal sub-features to avoid inflating the backlog.

Return your response strictly in JSON format matching the following schema:
{
  "epics": [
    {
      "id": "EPIC-001",
      "title": "Epic Title",
      "description": "Epic description",
      "features": ["Sub-feature 1", "Sub-feature 2"]
    }
  ]
}
`;
