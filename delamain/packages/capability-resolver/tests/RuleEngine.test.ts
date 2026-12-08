import { describe, it, expect } from 'vitest';
import { RuleEngine } from '../src/engine/RuleEngine';
import { Task, ProjectContext } from '../src/types';

describe('RuleEngine', () => {
  it('should match language correctly', () => {
    const engine = new RuleEngine();
    engine.addRules([
      {
        name: 'TS Rule',
        match: { language: 'typescript' },
        skills: ['ts-skill'],
        mcps: []
      }
    ]);

    const task: Task = {
      id: '1',
      description: 'Test task',
      tags: [],
      priority: 'high',
      agent: 'Developer',
      workflow: 'default',
      type: 'feature',
      language: 'typescript'
    };

    const matches = engine.evaluate(task);
    expect(matches.length).toBe(1);
    expect(matches[0].name).toBe('TS Rule');
  });

  it('should not match if language differs', () => {
    const engine = new RuleEngine();
    engine.addRules([
      {
        name: 'TS Rule',
        match: { language: 'typescript' },
        skills: ['ts-skill'],
        mcps: []
      }
    ]);

    const task: Task = {
      id: '2',
      description: 'Test task 2',
      tags: [],
      priority: 'high',
      agent: 'Developer',
      workflow: 'default',
      type: 'feature',
      language: 'python'
    };

    const matches = engine.evaluate(task);
    expect(matches.length).toBe(0);
  });
});
