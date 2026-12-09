import { Rule, Skill, Task } from '../types';
import { CapabilityRegistry } from '../registry/CapabilityRegistry';

export class SkillResolver {
  constructor(private registry: CapabilityRegistry) {}

  public resolve(matchedRules: Rule[], task: Task): Skill[] {
    const selectedSkills = new Set<string>();

    // 1. Add skills from matching rules
    for (const rule of matchedRules) {
      for (const skillName of rule.skills) {
        selectedSkills.add(skillName);
      }
    }

    // 2. Map string names to Skill objects
    const resolvedSkills: Skill[] = [];
    for (const skillName of selectedSkills) {
      const skill = this.registry.getSkill(skillName);
      if (skill) {
        resolvedSkills.push(skill);
      } else {
        // Validation will handle missing skills later, but we can store a dummy or just skip
        // for now we just skip or we could return strings.
        // Returning only valid skills here, Validator will catch missing ones if we passed strings.
        // Actually, it's better to return the requested strings and let validator fail if missing.
        // But the return type is Skill[]. Let's just create a dummy skill to pass to validator.
        resolvedSkills.push({ name: skillName, description: 'Missing skill' });
      }
    }

    return resolvedSkills;
  }
}
