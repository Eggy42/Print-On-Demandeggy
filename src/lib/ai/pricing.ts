/**
 * Published list prices used to ESTIMATE AI spend (US dollars).
 * These are estimates for budgeting only — your Anthropic / Google invoices
 * are the source of truth. Update here when providers change prices.
 */
type TokenPrice = { inputPerMTok: number; outputPerMTok: number; cacheReadPerMTok: number };

export const CLAUDE_PRICES: Record<string, TokenPrice> = {
  "claude-opus-5-5": { inputPerMTok: 4, outputPerMTok: 20, cacheReadPerMTok: 0.2 },
  "claude-sonnet-5-5": { inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.1 },
  "claude-haiku-5-5": { inputPerMTok: 0.1, outputPerMTok: 0.5, cacheReadPerMTok: 0.01 },
  "claude-fable-5-2": { inputPerMTok: 8, outputPerMTok: 40, cacheReadPerMTok: 0.2 },
  "claude-opus-5": { inputPerMTok: 5, outputPerMTok: 25, cacheReadPerMTok: 0.5 },
  "claude-opus-4-8": { inputPerMTok: 5, outputPerMTok: 25, cacheReadPerMTok: 0.5 },
};

/** Claude web search server tool: 10 US dollars per 1,000 searches. */
export const WEB_SEARCH_USD_PER_REQUEST = 0.01;
const CACHE_WRITE_MULTIPLIER = 1.25;

// Unknown models are priced at the most expensive known rate so budgets stay conservative.
const FALLBACK_PRICE: TokenPrice = { inputPerMTok: 8, outputPerMTok: 40, cacheReadPerMTok: 0.5 };

export type ClaudeUsageNumbers = {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  webSearchRequests: number;
};

export function estimateClaudeCostUsd(model: string, u: ClaudeUsageNumbers): number {
  const price = CLAUDE_PRICES[model] ?? FALLBACK_PRICE;
  const cost =
    (u.inputTokens * price.inputPerMTok +
      u.outputTokens * price.outputPerMTok +
      u.cacheReadTokens * price.cacheReadPerMTok +
      u.cacheWriteTokens * price.inputPerMTok * CACHE_WRITE_MULTIPLIER) /
      1_000_000 +
    u.webSearchRequests * WEB_SEARCH_USD_PER_REQUEST;
  return Math.round(cost * 1_000_000) / 1_000_000;
}
