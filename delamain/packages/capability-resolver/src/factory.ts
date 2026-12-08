import { CapabilityResolver } from './CapabilityResolver';
import { CapabilityRegistry } from './registry/CapabilityRegistry';
import { ProjectAnalyzer } from './analyzers/ProjectAnalyzer';
import { EnvironmentAnalyzer } from './analyzers/EnvironmentAnalyzer';
import { RuleEngine } from './engine/RuleEngine';
import { SkillResolver } from './resolvers/SkillResolver';
import { MCPResolver } from './resolvers/MCPResolver';
import { CapabilityValidator } from './validator/CapabilityValidator';
import { CapabilityCache } from './cache/CapabilityCache';
import { CapabilityEventEmitter } from './events/CapabilityEventEmitter';

export function createCapabilityResolver(): CapabilityResolver {
  const registry = new CapabilityRegistry();
  return new CapabilityResolver(
    registry,
    new ProjectAnalyzer(),
    new EnvironmentAnalyzer(registry),
    new RuleEngine(),
    new SkillResolver(registry),
    new MCPResolver(registry),
    new CapabilityValidator(registry),
    new CapabilityCache(),
    new CapabilityEventEmitter()
  );
}
