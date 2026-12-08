import { TokenEstimator } from '../interfaces';

export class HeuristicEstimator implements TokenEstimator {
  private charactersPerToken: number;

  constructor(charactersPerToken: number = 4) {
    // A common heuristic is ~4 characters per token for English text
    this.charactersPerToken = charactersPerToken;
  }

  estimate(text: string): number {
    if (!text) {
      return 0;
    }
    // Add a safety margin of 15% as requested by design
    const baseEstimate = Math.ceil(text.length / this.charactersPerToken);
    const safetyMargin = Math.ceil(baseEstimate * 0.15);
    
    return baseEstimate + safetyMargin;
  }
}
