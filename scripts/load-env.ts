import { config } from "dotenv";
// Load .env.local first (developer secrets), then .env as a fallback.
config({ path: ".env.local", quiet: true });
config({ quiet: true });
