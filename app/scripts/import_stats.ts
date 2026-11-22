import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const BATCH = 200;

type EpisodeRow = { id: string; view_count: number | null; published_at: number | null; has_thumbnail: boolean };

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

function toStats(row: EpisodeRow) {
  return {
    videoId: row.id,
    viewCount: row.view_count ?? undefined,
    publishedAt: row.published_at ?? undefined,
    hasThumbnail: row.has_thumbnail,
  };
}

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const secret = requireEnv("IMPORT_SECRET");
  const rows = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "data", "episodes.json"), "utf-8")) as EpisodeRow[];
  for (let index = 0; index < rows.length; index += BATCH) {
    await client.mutation(api.importer.patchEpisodeStats, { secret, stats: rows.slice(index, index + BATCH).map(toStats) });
  }
  console.log(`patched stats for ${rows.length} episodes`);
}

await main();
