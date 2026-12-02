import { createInterface } from "node:readline/promises";
import { hashPassword } from "../src/lib/auth/password";

/** Usage: npm run auth:hash-password   (prompts for the password, prints OWNER_PASSWORD_HASH) */
async function main() {
  let password = process.env.PASSWORD;
  if (!password) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question("Choose your dashboard password (12+ characters): ");
    rl.close();
  }
  const hash = await hashPassword(password);
  console.log("\nAdd this line to your environment settings:\n");
  console.log(`OWNER_PASSWORD_HASH=${hash}\n`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
