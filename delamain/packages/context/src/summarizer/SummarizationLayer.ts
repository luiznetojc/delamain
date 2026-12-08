export interface ExecutiveSummary {
  changes: string[];
  filesModified: string[];
  dependenciesAdded: string[];
  risks: string[];
  nextSteps: string[];
}

export class SummarizationLayer {

  public generateDiffFirstSummary(
    diffText: string, 
    contextSummary: string
  ): string {
    return `
### Diff-First Context
${diffText}

### Executive Summary
${contextSummary}
    `.trim();
  }

  public parseExecutiveSummary(summaryObj: ExecutiveSummary): string {
    let output = '';
    
    if (summaryObj.changes.length > 0) {
      output += '## Changes\n' + summaryObj.changes.map(c => `- ${c}`).join('\n') + '\n\n';
    }
    if (summaryObj.filesModified.length > 0) {
      output += '## Files Modified\n' + summaryObj.filesModified.map(f => `- ${f}`).join('\n') + '\n\n';
    }
    if (summaryObj.dependenciesAdded.length > 0) {
      output += '## Dependencies Added\n' + summaryObj.dependenciesAdded.map(d => `- ${d}`).join('\n') + '\n\n';
    }
    if (summaryObj.risks.length > 0) {
      output += '## Risks\n' + summaryObj.risks.map(r => `- ${r}`).join('\n') + '\n\n';
    }
    if (summaryObj.nextSteps.length > 0) {
      output += '## Next Steps\n' + summaryObj.nextSteps.map(n => `- ${n}`).join('\n') + '\n\n';
    }

    return output.trim();
  }
}
