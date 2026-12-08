import { CapabilityRegistry } from '../registry/CapabilityRegistry';
import { EnvironmentContext, Skill, MCP } from '../types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  suggestions: string[];
}

export class CapabilityValidator {
  constructor(private registry: CapabilityRegistry) {}

  public validate(skills: Skill[], mcps: MCP[], env: EnvironmentContext): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      suggestions: []
    };

    // Validate Skills
    for (const skill of skills) {
      if (!this.registry.hasSkill(skill.name)) {
        result.isValid = false;
        result.errors.push(`Skill '${skill.name}' is not registered or installed.`);
        result.suggestions.push(`Run 'platform skills add ${skill.name}' to install.`);
      }

      // Check dependencies if any
      if (skill.dependencies) {
        for (const dep of skill.dependencies) {
          if (!this.registry.hasSkill(dep)) {
            result.isValid = false;
            result.errors.push(`Skill '${skill.name}' requires dependency '${dep}', which is missing.`);
          }
        }
      }
    }

    // Validate MCPs
    for (const mcp of mcps) {
      if (!this.registry.hasMCP(mcp.name)) {
        result.isValid = false;
        result.errors.push(`MCP '${mcp.name}' is not registered or active.`);
        result.suggestions.push(`Run 'platform mcps add ${mcp.name}' or check your MCP config.`);
      }
    }

    return result;
  }
}
