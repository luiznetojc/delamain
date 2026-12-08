import * as fs from 'fs/promises';
import * as path from 'path';
import { ProjectContext } from '../types';

export class ProjectAnalyzer {
  public async analyze(projectPath: string): Promise<ProjectContext> {
    const context: ProjectContext = {
      dependencies: {},
      devDependencies: {},
      hasDockerfile: false,
      hasReadme: false,
      structure: [],
      summary: ''
    };

    try {
      const files = await fs.readdir(projectPath);
      context.structure = files;

      if (files.includes('Dockerfile')) context.hasDockerfile = true;
      if (files.includes('README.md') || files.includes('README')) context.hasReadme = true;

      // Check for Node.js package.json
      if (files.includes('package.json')) {
        const pkgContent = await fs.readFile(path.join(projectPath, 'package.json'), 'utf-8');
        const pkg = JSON.parse(pkgContent);
        context.dependencies = pkg.dependencies || {};
        context.devDependencies = pkg.devDependencies || {};
        context.language = this.detectLanguage(pkg, files);
        context.framework = this.detectFramework(pkg);
      }

      // Add other language detectors (e.g. requirements.txt for python, pom.xml for java) here
      
      context.summary = `Project configured with ${context.language || 'unknown language'} and ${context.framework || 'no specific framework'}.`;
      
    } catch (error) {
      console.warn(`Error analyzing project at ${projectPath}:`, error);
    }

    return context;
  }

  private detectLanguage(pkg: any, files: string[]): string {
    if (files.includes('tsconfig.json') || pkg.devDependencies?.typescript || pkg.dependencies?.typescript) {
      return 'typescript';
    }
    return 'javascript';
  }

  private detectFramework(pkg: any): string | undefined {
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (allDeps['react'] || allDeps['react-dom']) return 'react';
    if (allDeps['vue']) return 'vue';
    if (allDeps['@angular/core']) return 'angular';
    if (allDeps['express']) return 'express';
    if (allDeps['nestjs'] || allDeps['@nestjs/core']) return 'nestjs';
    if (allDeps['next']) return 'nextjs';
    return undefined;
  }
}
