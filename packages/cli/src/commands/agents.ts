import fs from 'fs';
import path from 'path';
import picocolors from 'picocolors';

export async function agentsCommand() {
  console.log(picocolors.bold(picocolors.blue('Available Agents:')));
  const agentsDir = path.join(process.cwd(), 'packages', 'agents');
  
  if (fs.existsSync(agentsDir)) {
    const agents = fs.readdirSync(agentsDir).filter(f => fs.statSync(path.join(agentsDir, f)).isDirectory());
    for (const agent of agents) {
      console.log(`- ${picocolors.green(agent)}`);
    }
  } else {
    // Fallback hardcoded list
    console.log(`- ${picocolors.green('base-agent')}`);
    console.log(`- ${picocolors.green('planning-agent')}`);
  }
  console.log();
}
