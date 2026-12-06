import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";

type AdminHttpClient = ConvexHttpClient & { setAdminAuth(token: string): void };

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

export function adminClient(): ConvexHttpClient {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL")) as AdminHttpClient;
  client.setAdminAuth(requireEnv("CONVEX_ADMIN_KEY"));
  return client;
}
