import { AgentContext, Task } from '../../domain/models/index.js';

export class PromptBuilder {
  buildPrompt(task: Task, context: AgentContext, systemRules: string, agentObjective: string): string {
    return `
You are an AI Agent within the Prompt Mestre platform.

# Objective
${agentObjective}

# System Rules
${systemRules}

# Architecture
${context.architecture}

# Recent Decisions
${context.recentDecisions}

# Relevant Files
${context.relevantFiles.join(', ')}

# Task Definition
ID: ${task.id}
Description:
${task.description}

Please output your result based on the task description.
`;
  }
}
