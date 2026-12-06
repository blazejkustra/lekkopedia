import { readFileSync } from "node:fs";
import { join } from "node:path";
import { internal } from "../convex/_generated/api.js";
import { adminClient } from "./admin_client.ts";

const BATCH = 200;

type EpisodeRow = { id: string; view_count: number | null; published_at: number | null; has_thumbnail: boolean };

function toStats(row: EpisodeRow) {
  return {
    videoId: row.id,
    viewCount: row.view_count ?? undefined,
    publishedAt: row.published_at ?? undefined,
    hasThumbnail: row.has_thumbnail,
  };
}

async function main() {
  const client = adminClient();
  const rows = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "data", "episodes.json"), "utf-8")) as EpisodeRow[];
  for (let index = 0; index < rows.length; index += BATCH) {
    await client.mutation(internal.importer.patchEpisodeStats, { stats: rows.slice(index, index + BATCH).map(toStats) });
  }
  console.log(`patched stats for ${rows.length} episodes`);
}

await main();
