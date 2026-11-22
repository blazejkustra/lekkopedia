import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import type { Id } from "../convex/_generated/dataModel.js";

const USAGE = "usage: npm run vault -- list | approve <id> | reject <id>";

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

async function listPending(client: ConvexHttpClient, secret: string) {
  const items = await client.query(api.vault.pending, { secret });
  if (items.length === 0) {
    console.log("no pending items");
  }
  for (const item of items) {
    console.log(`${item._id}  ${item.kind}  "${item.title}"  ${item.author ?? "anonim"}  ${new Date(item.createdAt).toISOString()}\n  ${item.url}`);
  }
}

async function decide(client: ConvexHttpClient, secret: string, id: string, decision: "approved" | "rejected") {
  const result = await client.mutation(api.vault.moderate, { secret, id: id as Id<"vaultItems">, decision });
  console.log(`${result.id}: ${result.status}`);
}

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const secret = requireEnv("VAULT_ADMIN_SECRET");
  const [command, id] = process.argv.slice(2);
  if (command === "list") {
    await listPending(client, secret);
  } else if ((command === "approve" || command === "reject") && id) {
    await decide(client, secret, id, command === "approve" ? "approved" : "rejected");
  } else {
    console.log(USAGE);
  }
}

await main();
