import { describe, it, expect } from 'vitest';
import {
  CapabilityResolver,
  CapabilityRegistry,
  ProjectAnalyzer,
  EnvironmentAnalyzer,
  RuleEngine,
  SkillResolver,
  MCPResolver,
  CapabilityValidator,
  CapabilityCache,
  CapabilityEventEmitter,
  Task,
  ProjectContext,
  EnvironmentContext,
} from '../packages/capability-resolver/src/index';

class MockProjectAnalyzer extends ProjectAnalyzer {
  async analyze(): Promise<ProjectContext> {
    return {
      language: 'typescript',
      framework: 'fastify',
      architecture: 'clean-architecture',
      dependencies: { fastify: '^4.26.0' },
      devDependencies: { typescript: '^5.4.5', vitest: '^1.5.0' },
      hasDockerfile: true,
      hasReadme: true,
      structure: ['packages', 'apps'],
      summary: 'TypeScript Fastify monorepo',
    };
  }
}

class MockEnvironmentAnalyzer extends EnvironmentAnalyzer {
  async analyze(): Promise<EnvironmentContext> {
    return {
      os: 'darwin',
      nodeVersion: 'v22.17.1',
      hasDocker: true,
      hasGit: true,
      installedTools: ['git', 'node', 'docker'],
      availableMCPs: ['filesystem', 'git'],
      installedSkills: ['backend-node', 'clean-architecture'],
    };
  }
}

function buildResolver() {
  const registry = new CapabilityRegistry();
  registry.registerSkill({ name: 'backend-node', description: 'Node.js backend patterns' });
  registry.registerSkill({ name: 'clean-architecture', description: 'Clean Architecture rules' });
  registry.registerMCP({ name: 'filesystem', description: 'Local filesystem MCP' });
  registry.registerMCP({ name: 'git', description: 'Git operations MCP' });

  const ruleEngine = new RuleEngine();
  ruleEngine.addRules([
    {
      name: 'Backend TypeScript Rule',
      match: { language: 'typescript', tags: ['backend'] },
      skills: ['backend-node', 'clean-architecture'],
      mcps: ['filesystem', 'git'],
    },
    {
      name: 'Missing Capability Rule',
      match: { tags: ['k8s'] },
      skills: ['kubernetes-ops'],
      mcps: ['kubectl-mcp'],
    },
  ]);

  const emitter = new CapabilityEventEmitter();
  const resolver = new CapabilityResolver(
    registry,
    new MockProjectAnalyzer(),
    new MockEnvironmentAnalyzer(registry),
    ruleEngine,
    new SkillResolver(registry),
    new MCPResolver(registry),
    new CapabilityValidator(registry),
    new CapabilityCache(),
    emitter
  );

  return { resolver, registry, emitter };
}

describe('CapabilityResolver & Remediation Validation', () => {
  it('resolves Skills and MCPs from rules and hits cache on repeated resolutions', async () => {
    const { resolver, emitter } = buildResolver();
    const events: string[] = [];
    emitter.on('CapabilityCacheMiss', () => events.push('miss'));
    emitter.on('CapabilityCacheHit', () => events.push('hit'));
    emitter.on('CapabilityResolved', () => events.push('resolved'));

    const task: Task = {
      id: 'TASK-101',
      description: 'Create REST endpoint with Clean Architecture',
      tags: ['backend'],
      priority: 'high',
      agent: 'Developer',
      workflow: 'default',
      type: 'feature',
      language: 'typescript',
    };

    const plan1 = await resolver.resolve(task, '/mock/project');
    expect(plan1.skills).toEqual(['backend-node', 'clean-architecture']);
    expect(plan1.mcps).toEqual(['filesystem', 'git']);

    const plan2 = await resolver.resolve(task, '/mock/project');
    expect(plan2).toEqual(plan1);
    expect(events).toEqual(['miss', 'resolved', 'hit']);
  });

  it('produces actionable remediation errors and suggestions for missing Skills, dependencies, and MCPs', () => {
    const registry = new CapabilityRegistry();
    registry.registerSkill({
      name: 'deploy-aws',
      dependencies: ['terraform-core'],
    });
    const validator = new CapabilityValidator(registry);

    const env: EnvironmentContext = {
      os: 'darwin',
      nodeVersion: 'v22.17.1',
      hasDocker: true,
      hasGit: true,
      installedTools: ['git'],
      availableMCPs: [],
      installedSkills: ['deploy-aws'],
    };

    const result = validator.validate(
      [{ name: 'deploy-aws', dependencies: ['terraform-core'] }, { name: 'unregistered-skill' }],
      [{ name: 'missing-mcp' }],
      env
    );

    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(3);
    expect(result.errors.some((e) => e.includes("requires dependency 'terraform-core'"))).toBe(true);
    expect(result.suggestions.some((s) => s.includes('platform skills add unregistered-skill'))).toBe(true);
    expect(result.suggestions.some((s) => s.includes('platform mcps add missing-mcp'))).toBe(true);
  });
});
