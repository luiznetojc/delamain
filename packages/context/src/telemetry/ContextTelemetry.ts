import { ContextTelemetryData } from '../models';

export class ContextTelemetry {
  private currentData: ContextTelemetryData;
  private startTime: number;

  constructor() {
    this.currentData = {
      tokensSent: 0,
      tokensSaved: 0,
      filesLoaded: 0,
      cacheHits: 0,
      cacheMisses: 0,
      compressionApplied: false,
      summarySize: 0,
      executionTimeMs: 0
    };
    this.startTime = Date.now();
  }

  public recordTokens(sent: number, saved: number) {
    this.currentData.tokensSent += sent;
    this.currentData.tokensSaved += saved;
  }

  public recordFileLoad() {
    this.currentData.filesLoaded += 1;
  }

  public recordCache(hit: boolean) {
    if (hit) {
      this.currentData.cacheHits += 1;
    } else {
      this.currentData.cacheMisses += 1;
    }
  }

  public recordCompression(applied: boolean) {
    this.currentData.compressionApplied = applied;
  }

  public recordSummarySize(size: number) {
    this.currentData.summarySize = size;
  }

  public finishRecording(): ContextTelemetryData {
    this.currentData.executionTimeMs = Date.now() - this.startTime;
    // In a real implementation, you would emit this data to an observability tool
    return { ...this.currentData };
  }
}
