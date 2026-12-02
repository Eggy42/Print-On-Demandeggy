import { getEnv } from "@/lib/env";

export type IntegrationStatus = {
  id: string;
  name: string;
  purpose: string;
  phase: number;
  configured: boolean;
  /** Plain-language note on what the official API can and cannot do. */
  limits: string;
};

/** Reports which integrations have credentials. Never returns the secrets themselves. */
export function integrationStatuses(): IntegrationStatus[] {
  const env = getEnv();
  return [
    {
      id: "anthropic",
      name: "Anthropic Claude",
      purpose: "Reasoning, research synthesis, scoring explanations, listing copy",
      phase: 1,
      configured: Boolean(env.ANTHROPIC_API_KEY),
      limits: "Pay-per-use. Includes a web search tool for permitted public research.",
    },
    {
      id: "etsy",
      name: "Etsy Open API v3",
      purpose: "Market research (public listings, shops, reviews) and your own shop's listings",
      phase: 2,
      configured: Boolean(env.ETSY_API_KEY),
      limits: "Requires an approved Etsy developer app. Does not expose other sellers' sales or bestseller badges.",
    },
    {
      id: "gemini",
      name: "Google Gemini (images)",
      purpose: "Original artwork generation and variations",
      phase: 3,
      configured: Boolean(env.GEMINI_API_KEY),
      limits: "Pay-per-image. Native output is below print resolution and has no transparency; needs upscaling and background removal.",
    },
    {
      id: "printify",
      name: "Printify",
      purpose: "Blank products, print providers, costs, mockups, Etsy publishing",
      phase: 4,
      configured: Boolean(env.PRINTIFY_API_TOKEN),
      limits: "Free personal API token. Publishing goes through your connected Etsy shop.",
    },
    {
      id: "pinterest",
      name: "Pinterest Trends",
      purpose: "Trending search keywords",
      phase: 2,
      configured: Boolean(env.PINTEREST_ACCESS_TOKEN),
      limits: "Trends endpoint requires an approved Pinterest developer app.",
    },
    {
      id: "reddit",
      name: "Reddit",
      purpose: "Community interest signals",
      phase: 2,
      configured: Boolean(env.REDDIT_CLIENT_ID && env.REDDIT_CLIENT_SECRET),
      limits: "Commercial use of the Data API requires Reddit's approval.",
    },
  ];
}
