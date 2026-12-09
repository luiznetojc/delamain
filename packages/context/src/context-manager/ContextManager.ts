import { ArtifactStore, MemoryStore, ContextCache, TokenEstimator } from '../interfaces';
import { ContextObject, ContextBudget, ContextTelemetryData, MemoryLevel } from '../models';
import { BudgetManager, AgentRole } from '../budget-manager/BudgetManager';
import { FileSelectionEngine, FileSelectionOptions } from '../file-selector/FileSelectionEngine';
import { ContextCompressor } from '../compression/ContextCompressor';
import { SummarizationLayer, ExecutiveSummary } from '../summarizer/SummarizationLayer';
import { ContextTelemetry } from '../telemetry/ContextTelemetry';

export interface ContextManagerOptions {
  artifactStore: ArtifactStore;
  memoryStore: MemoryStore;
  cache: ContextCache;
  estimator: TokenEstimator;
  maxPlatformTokens: number;
}

export class ContextManager {
  private artifactStore: ArtifactStore;
  private memoryStore: MemoryStore;
  private cache: ContextCache;
  private budgetManager: BudgetManager;
  private fileSelector: FileSelectionEngine;
  private compressor: ContextCompressor;
  private summarizer: SummarizationLayer;

  constructor(options: ContextManagerOptions) {
    this.artifactStore = options.artifactStore;
    this.memoryStore = options.memoryStore;
    this.cache = options.cache;
    
    this.budgetManager = new BudgetManager(options.estimator, options.maxPlatformTokens);
    this.fileSelector = new FileSelectionEngine(this.cache);
    this.compressor = new ContextCompressor();
    this.summarizer = new SummarizationLayer();
  }

  public async assembleContext(
    role: AgentRole, 
    objective: string,
    inputs: Record<string, any>,
    requiredOutputs: string[],
    fileOptions: FileSelectionOptions,
    availableFiles: string[]
  ): Promise<{ context: ContextObject, telemetry: ContextTelemetryData }> {
    const telemetry = new ContextTelemetry();
    
    // 1. Calculate Budget
    const budget = this.budgetManager.calculateBudget(role);
    
    // 2. Select Files
    const relevantFiles = await this.fileSelector.selectRelevantFiles(availableFiles, fileOptions);
    relevantFiles.forEach(() => telemetry.recordFileLoad());

    // 3. Optional: Summarize or Compress Inputs
    const compressedObjective = this.compressor.compress(objective);
    if (compressedObjective !== objective) {
      telemetry.recordCompression(true);
    }
    
    // We mock the saving of an artifact just to show interaction
    // In a real flow, planners generate artifacts and backend engineers consume them
    
    const contextObj: ContextObject = {
      objective: compressedObjective,
      inputs,
      requiredOutputs,
      artifacts: [],
      memories: [],
      sharedReferences: [],
      cachedFiles: []
    };

    // Calculate tokens
    const textToEstimate = JSON.stringify(contextObj);
    const estimatedTokens = this.budgetManager.estimateTextTokens(textToEstimate);
    telemetry.recordTokens(estimatedTokens, 0); // Simplified telemetry logic for example

    return {
      context: contextObj,
      telemetry: telemetry.finishRecording()
    };
  }
}
