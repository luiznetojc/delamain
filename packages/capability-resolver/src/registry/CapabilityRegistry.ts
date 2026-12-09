import { Skill, MCP } from '../types';

export class CapabilityRegistry {
  private skills = new Map<string, Skill>();
  private mcps = new Map<string, MCP>();

  public registerSkill(skill: Skill): void {
    this.skills.set(skill.name, skill);
  }

  public registerMCP(mcp: MCP): void {
    this.mcps.set(mcp.name, mcp);
  }

  public getSkill(name: string): Skill | undefined {
    return this.skills.get(name);
  }

  public getMCP(name: string): MCP | undefined {
    return this.mcps.get(name);
  }

  public hasSkill(name: string): boolean {
    return this.skills.has(name);
  }

  public hasMCP(name: string): boolean {
    return this.mcps.has(name);
  }

  public getAllSkills(): Skill[] {
    return Array.from(this.skills.values());
  }

  public getAllMCPs(): MCP[] {
    return Array.from(this.mcps.values());
  }

  public clear(): void {
    this.skills.clear();
    this.mcps.clear();
  }
}
