import picocolors from 'picocolors';

export async function providersCommand() {
  console.log(picocolors.bold(picocolors.blue('Available Providers:')));
  console.log(`- ${picocolors.green('MockProvider')} (Testing/Mocking)`);
  console.log(`- ${picocolors.green('AntigravityProvider')} (Google DeepMind)`);
  console.log();
}
