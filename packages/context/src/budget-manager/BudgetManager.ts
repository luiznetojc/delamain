import { TokenEstimator } from '../interfaces';
import { ContextBudget } from '../models';

export type AgentRole = 'Planner' | 'Architect' | 'Backend' | 'Reviewer' | 'Tester';

export class BudgetManager {
  private estimator: TokenEstimator;
  private maxTokensLimit: number;
  
  // Percentages based on design document
  private budgetAllocations: Record<AgentRole, number> = {
    Planner: 0.15,
    Architect: 0.20,
    Backend: 0.35,
    Reviewer: 0.15,
    Tester: 0.15
  };

  constructor(estimator: TokenEstimator, maxTokensLimit: number) {
    this.estimator = estimator;
    this.maxTokensLimit = maxTokensLimit;
  }

  public calculateBudget(role: AgentRole): ContextBudget {
    const allocation = this.budgetAllocations[role] || 0.10;
    const roleTokens = Math.floor(this.maxTokensLimit * allocation);
    
    // Emergency reserve (e.g. 10% of role tokens)
    const emergencyTokens = Math.floor(roleTokens * 0.10);
    const maxTokens = roleTokens - emergencyTokens;

    return {
      maxTokens,
      reservedTokens: 0,
      emergencyTokens,
      inputTokensUsed: 0,
      outputTokensExpected: 0,
      cacheTokensUsed: 0
    };
  }

  public estimateTextTokens(text: string): number {
    return this.estimator.estimate(text);
  }

  public checkBudgetExceeded(budget: ContextBudget, newText: string): boolean {
    const additionalTokens = this.estimateTextTokens(newText);
    return (budget.inputTokensUsed + additionalTokens) > budget.maxTokens;
  }
}
