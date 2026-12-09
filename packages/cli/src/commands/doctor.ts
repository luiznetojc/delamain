import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import picocolors from 'picocolors';
import ora from 'ora';

export async function doctorCommand() {
  console.log(picocolors.bold('Running Delamain CLI sanity checks...\n'));
  const spinner = ora('Checking system...').start();
  
  let checksPassed = 0;
  const totalChecks = 3;

  spinner.text = 'Checking for .ai-platform directory...';
  const platformDirName = '.ai-platform';
  const platformDir = path.join(process.cwd(), platformDirName);
  const homePlatformDir = path.join(process.env.HOME || '', platformDirName);
  const hasPlatformDir = fs.existsSync(platformDir) || fs.existsSync(homePlatformDir);
  
  spinner.text = 'Checking for config.yaml...';
  const configPath = path.join(process.cwd(), 'config.yaml');
  const platformConfigPath = path.join(platformDir, 'config.yaml');
  const hasConfig = fs.existsSync(configPath) || fs.existsSync(platformConfigPath);

  spinner.text = 'Checking for agy installation...';
  let agyInstalled = false;
  let agyVersion = '';
  try {
    agyVersion = execSync('agy --version', { stdio: 'pipe' }).toString().trim();
    agyInstalled = true;
  } catch (error) {
    try {
      execSync('which agy', { stdio: 'pipe' });
      agyInstalled = true;
    } catch (err) {
      agyInstalled = false;
    }
  }

  spinner.stop();

  if (hasPlatformDir) {
    console.log(`${picocolors.green('✔')} ${platformDirName} directory exists`);
    checksPassed++;
  } else {
    console.log(`${picocolors.red('✖')} ${platformDirName} directory not found (checked cwd and home)`);
  }

  if (hasConfig) {
    console.log(`${picocolors.green('✔')} config.yaml is present`);
    checksPassed++;
  } else {
    console.log(`${picocolors.red('✖')} config.yaml not found`);
  }

  if (agyInstalled) {
    console.log(`${picocolors.green('✔')} agy is installed ${agyVersion ? `(${agyVersion})` : ''}`);
    checksPassed++;
  } else {
    console.log(`${picocolors.red('✖')} agy is not installed or not in PATH`);
  }
  
  console.log();
  if (checksPassed === totalChecks) {
    console.log(picocolors.green('Diagnosis: All checks passed. The environment is healthy.'));
  } else {
    console.log(picocolors.yellow(`Diagnosis: ${checksPassed}/${totalChecks} checks passed. Please review the errors above.`));
  }
}
