import "./load-env";
import { AGENTS } from "../src/lib/agents/registry";
import { runAgent } from "../src/lib/agents/runner";
import { closeDb } from "../src/lib/db";

/**
 * Run agents from the command line or a scheduler (GitHub Actions).
 *   npm run agent -- system-check
 *   npm run agent -- --list
 */
async function main() {
  const [agentId, rawInput] = process.argv.slice(2);
  if (!agentId || agentId === "--list") {
    for (const a of AGENTS) console.log(`${a.status === "ready" ? "●" : "○"} ${a.id.padEnd(28)} ${a.name} (Phase ${a.phase})`);
    return;
  }
  const trigger = process.env.AGENT_TRIGGER === "schedule" ? "schedule" : "manual";
  const outcome = await runAgent(agentId, { trigger, input: rawInput ? JSON.parse(rawInput) : {} });
  console.log(JSON.stringify(outcome, null, 2));
  if (outcome.status === "failed") process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
