import { z } from "zod";
import { aiCheckAgent } from "./definitions/ai-check";
import { systemCheckAgent } from "./definitions/system-check";
import type { AgentCategory, AgentDefinition } from "./types";

/**
 * The agent roster. Add a new agent by writing a definition file and listing it
 * here — the dashboard, runner, scheduler and API pick it up automatically.
 */
function planned(def: {
  id: string;
  name: string;
  category: AgentCategory;
  description: string;
  phase: number;
  cadence: string;
}): AgentDefinition {
  return {
    ...def,
    status: "planned",
    usesPaidApis: true,
    inputSchema: z.unknown(),
    run: async () => {
      throw new Error(`${def.name} arrives in Phase ${def.phase}.`);
    },
  };
}

export const AGENTS: AgentDefinition[] = [
  planned({
    id: "etsy-market-research",
    name: "Etsy Market Research",
    category: "research",
    description:
      "Tracks popular listings, shops, prices, review activity and repeated themes on Etsy using the official API, and records how they change over time.",
    phase: 2,
    cadence: "Daily",
  }),
  planned({
    id: "competitor-intelligence",
    name: "Competitor Intelligence",
    category: "research",
    description:
      "Builds profiles of leading sellers in our niches: catalog focus, pricing, presentation, customer complaints and catalog gaps. Never copies their work.",
    phase: 2,
    cadence: "Daily",
  }),
  planned({
    id: "trend-discovery",
    name: "Viral Trend Discovery",
    category: "research",
    description:
      "Watches Google Trends, Pinterest, Reddit and the public web (through permitted sources) for rising interests that could become physical products.",
    phase: 2,
    cadence: "Daily",
  }),
  planned({
    id: "opportunity-scoring",
    name: "Trend Validation & Opportunity Scoring",
    category: "analysis",
    description:
      "Scores each opportunity 0-100 on demand, growth, saturation, margins, seasonality and IP risk, explains every score, and labels missing data instead of guessing.",
    phase: 2,
    cadence: "Daily",
  }),
  planned({
    id: "creative-design",
    name: "AI Creative & Design",
    category: "creative",
    description:
      "Turns validated opportunities into 5-10 original design concepts with Gemini, checks print requirements and builds a reusable design library.",
    phase: 3,
    cadence: "On demand",
  }),
  planned({
    id: "product-creation",
    name: "Product Creation",
    category: "operations",
    description:
      "Creates Printify product drafts, gathers mockups and exact production + shipping costs, recommends prices and flags low-margin products.",
    phase: 4,
    cadence: "On approval",
  }),
  planned({
    id: "listing-seo",
    name: "Etsy Listing & SEO",
    category: "operations",
    description:
      "Writes accurate, natural Etsy titles, descriptions, tags and attributes and saves them as drafts for your approval.",
    phase: 4,
    cadence: "On approval",
  }),
  planned({
    id: "performance-intelligence",
    name: "Sales & Performance Intelligence",
    category: "analysis",
    description:
      "Tracks real views, favorites, orders, costs and profit, finds winners and losers, and feeds what actually sells back into research.",
    phase: 5,
    cadence: "Daily",
  }),
  planned({
    id: "daily-report",
    name: "Daily Business Report",
    category: "analysis",
    description: "Summarises new trends, top opportunities, pending approvals, sales and recommended next actions.",
    phase: 5,
    cadence: "Daily",
  }),
  systemCheckAgent as AgentDefinition,
  aiCheckAgent as AgentDefinition,
];

export function getAgent(id: string): AgentDefinition | undefined {
  return AGENTS.find((a) => a.id === id);
}
