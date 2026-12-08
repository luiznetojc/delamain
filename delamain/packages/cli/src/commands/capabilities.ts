import fs from 'fs';
import path from 'path';
import picocolors from 'picocolors';

export async function capabilitiesCommand() {
  console.log(picocolors.bold(picocolors.blue('Available Capabilities:')));
  const pluginsDir = path.join(process.cwd(), 'packages', 'plugins');
  
  if (fs.existsSync(pluginsDir)) {
    const capabilities = fs.readdirSync(pluginsDir).filter(f => fs.statSync(path.join(pluginsDir, f)).isDirectory());
    for (const cap of capabilities) {
      console.log(`- ${picocolors.green(cap)}`);
    }
  } else {
    // Fallback hardcoded list
    console.log(`- ${picocolors.green('git-manager')}`);
    console.log(`- ${picocolors.green('storage-sqlite')}`);
  }
  console.log();
}
