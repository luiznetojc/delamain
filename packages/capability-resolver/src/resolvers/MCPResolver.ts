import { Rule, MCP, Task } from '../types';
import { CapabilityRegistry } from '../registry/CapabilityRegistry';

export class MCPResolver {
  constructor(private registry: CapabilityRegistry) {}

  public resolve(matchedRules: Rule[], task: Task): MCP[] {
    const selectedMCPs = new Set<string>();

    // 1. Add MCPs from matching rules
    for (const rule of matchedRules) {
      for (const mcpName of rule.mcps) {
        selectedMCPs.add(mcpName);
      }
    }

    // 2. Map string names to MCP objects
    const resolvedMCPs: MCP[] = [];
    for (const mcpName of selectedMCPs) {
      const mcp = this.registry.getMCP(mcpName);
      if (mcp) {
        resolvedMCPs.push(mcp);
      } else {
        // Validation will handle this
        resolvedMCPs.push({ name: mcpName, description: 'Missing MCP' });
      }
    }

    return resolvedMCPs;
  }
}
