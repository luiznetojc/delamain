import { Task, CapabilityPlan, ProjectContext, EnvironmentContext } from './types';
import { ProjectAnalyzer } from './analyzers/ProjectAnalyzer';
import { EnvironmentAnalyzer } from './analyzers/EnvironmentAnalyzer';
import { RuleEngine } from './engine/RuleEngine';
import { SkillResolver } from './resolvers/SkillResolver';
import { MCPResolver } from './resolvers/MCPResolver';
import { CapabilityValidator } from './validator/CapabilityValidator';
import { CapabilityCache } from './cache/CapabilityCache';
import { CapabilityRegistry } from './registry/CapabilityRegistry';
import { CapabilityEventEmitter } from './events/CapabilityEventEmitter';

export class CapabilityResolver {
  constructor(
    private registry: CapabilityRegistry,
    private projectAnalyzer: ProjectAnalyzer,
    private envAnalyzer: EnvironmentAnalyzer,
    private ruleEngine: RuleEngine,
    private skillResolver: SkillResolver,
    private mcpResolver: MCPResolver,
    private validator: CapabilityValidator,
    private cache: CapabilityCache,
    private emitter: CapabilityEventEmitter
  ) {}

  public async resolve(task: Task, projectPath: string): Promise<CapabilityPlan> {
    const startTime = Date.now();

    // 1. Analyze Project and Environment
    const projectCtx = await this.projectAnalyzer.analyze(projectPath);
    const envCtx = await this.envAnalyzer.analyze();

    // 2. Check Cache
    const cachedPlan = this.cache.get(task, envCtx, projectCtx);
    if (cachedPlan) {
      this.emitter.emit('CapabilityCacheHit', { taskId: task.id, plan: cachedPlan });
      return cachedPlan;
    }
    this.emitter.emit('CapabilityCacheMiss', { taskId: task.id });

    // 3. Evaluate Rules
    const matchedRules = this.ruleEngine.evaluate(task, projectCtx);

    // 4. Resolve Skills and MCPs
    const skills = this.skillResolver.resolve(matchedRules, task);
    const mcps = this.mcpResolver.resolve(matchedRules, task);

    skills.forEach(s => this.emitter.emit('SkillSelected', { taskId: task.id, skill: s.name, reason: 'Matched by rule engine' }));
    mcps.forEach(m => this.emitter.emit('MCPSelected', { taskId: task.id, mcp: m.name, reason: 'Matched by rule engine' }));

    // 5. Validate
    const validation = this.validator.validate(skills, mcps, envCtx);
    if (!validation.isValid) {
      this.emitter.emit('CapabilityValidationFailed', { taskId: task.id, errors: validation.errors });
      // Depending on strictness, we might throw or just proceed with missing capabilities.
      // We will proceed but log the errors.
    }

    // 6. Generate Plan
    const plan: CapabilityPlan = {
      task: {
        id: task.id,
        agent: task.agent,
        workflow: task.workflow
      },
      skills: skills.map(s => s.name),
      mcps: mcps.map(m => m.name),
      tools: [], // to be populated if MCP tools are resolved explicitly
      strategies: ['default'],
      loadOrder: [...skills.map(s => s.name), ...mcps.map(m => m.name)],
      justification: `Task analyzed for project ${projectCtx.framework || projectCtx.language || 'generic'}. Rules applied: ${matchedRules.map(r => r.name).join(', ')}.`
    };

    // 7. Cache Plan
    this.cache.set(task, envCtx, projectCtx, plan);

    const timeMs = Date.now() - startTime;
    this.emitter.emit('CapabilityPlanGenerated', { taskId: task.id, plan });
    this.emitter.emit('CapabilityResolved', { taskId: task.id, plan, timeMs });

    return plan;
  }
}
