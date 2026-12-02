import { z } from "zod";

/**
 * Server-side environment configuration.
 *
 * Every secret lives in environment variables (Netlify site settings in
 * production, a local `.env.local` file in development). Nothing in this file
 * is ever sent to the browser: it is only imported from server code.
 *
 * Integration keys are optional. When one is missing, the matching feature is
 * shown as "Not connected" in Settings instead of failing silently.
 */
const optional = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Core
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  OWNER_EMAIL: z.string().email(),
  OWNER_PASSWORD_HASH: z.string().startsWith("scrypt.", "Run `npm run auth:hash-password` to create this value"),

  // Used by the scheduler (GitHub Actions / Netlify) to trigger agent runs.
  CRON_SECRET: optional,

  // AI providers
  ANTHROPIC_API_KEY: optional,
  CLAUDE_MODEL: z.string().default("claude-opus-5-5"),
  GEMINI_API_KEY: optional,

  // Commerce integrations
  PRINTIFY_API_TOKEN: optional,
  ETSY_API_KEY: optional,
  ETSY_SHARED_SECRET: optional,

  // Trend sources (optional, each requires its own approval)
  PINTEREST_ACCESS_TOKEN: optional,
  REDDIT_CLIENT_ID: optional,
  REDDIT_CLIENT_SECRET: optional,

  // Spending guardrail for AI usage, in US dollars per UTC day.
  DAILY_AI_BUDGET_USD: z.coerce.number().positive().default(5),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}\nSee docs/SETUP.md.`);
  }
  cached = parsed.data;
  return cached;
}

/** For tests only. */
export function resetEnvCache() {
  cached = undefined;
}
