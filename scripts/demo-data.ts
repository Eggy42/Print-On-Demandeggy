import "./load-env";
import { closeDb } from "../src/lib/db";
import { clearDemoData, seedDemoData } from "../src/lib/data/demo";

/** npm run demo:seed  |  npm run demo:clear */
async function main() {
  const cmd = process.argv[2];
  if (cmd === "seed") {
    await seedDemoData();
    console.log("✓ Demo data loaded (all rows flagged is_demo and labelled DEMO in the UI)");
  } else if (cmd === "clear") {
    await clearDemoData();
    console.log("✓ Demo data removed");
  } else {
    console.log("Usage: tsx scripts/demo-data.ts seed|clear");
  }
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
