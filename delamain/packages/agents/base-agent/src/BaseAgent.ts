import { Agent, AgentContext, AIProvider, PromptBuilder, Task, TaskResult } from '@prompt-mestre/core';

export abstract class BaseAgent implements Agent {
  abstract name: string;
  abstract role: string;
  abstract objective: string;
  abstract systemRules: string;

  constructor(
    protected provider: AIProvider,
    protected promptBuilder: PromptBuilder
  ) {}

  async execute(task: Task, context: AgentContext): Promise<TaskResult> {
    const prompt = this.promptBuilder.buildPrompt(
      task,
      context,
      this.systemRules,
      this.objective
    );

    try {
      const output = await this.provider.execute(prompt, context as unknown as Record<string, any>);
      return {
        success: true,
        output
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}
