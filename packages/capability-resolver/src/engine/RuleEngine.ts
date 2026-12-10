import * as fs from 'fs/promises';
import * as yaml from 'yaml';
import { Rule, RuleMatch, Task, ProjectContext } from '../types';

export class RuleEngine {
  private rules: Rule[] = [];

  public async loadRulesFromFile(filePath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const parsed = yaml.parse(content);
      if (parsed && Array.isArray(parsed.rules)) {
        this.addRules(parsed.rules);
      }
    } catch (error) {
      // If file doesn't exist, we just log or ignore based on system design
      console.warn(`Could not load rules from ${filePath}:`, error);
    }
  }

  public addRules(rules: Rule[]): void {
    this.rules.push(...rules);
  }

  public getRules(): Rule[] {
    return this.rules;
  }

  public evaluate(task: Task, projectCtx?: ProjectContext): Rule[] {
    return this.rules.filter(rule => this.isMatch(rule.match, task, projectCtx));
  }

  private isMatch(match: RuleMatch, task: Task, projectCtx?: ProjectContext): boolean {
    if (!match) return true; // If no match criteria, it applies to everything

    // Check language
    if (match.language) {
      const taskLang = task.language || projectCtx?.language;
      if (taskLang !== match.language) return false;
    }

    // Check tags
    if (match.tags && match.tags.length > 0) {
      const taskTags = task.tags || [];
      const hasAllTags = match.tags.every(tag => taskTags.includes(tag));
      if (!hasAllTags) return false;
    }

    // Check framework
    if (match.framework) {
      const taskFramework = task.framework || projectCtx?.framework;
      if (taskFramework !== match.framework) return false;
    }

    // Check architecture
    if (match.architecture) {
      const taskArch = task.architecture || projectCtx?.architecture;
      if (taskArch !== match.architecture) return false;
    }

    return true;
  }
}
