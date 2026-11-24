import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import type { Id } from "../convex/_generated/dataModel.js";

const ROOT = join(import.meta.dirname, "..", "..");
const SOUNDBOARD_DIR = join(ROOT, "meta", "soundboard");

type Clip = {
  slug: string;
  label: string;
  loreSlug: string;
  file: string;
  videoId: string;
  startMs: number;
  durationSeconds: number;
  rank: number;
  weight: number;
};
type EpisodeRow = { id: string; title: string; number: number | null; date: string | null };

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf-8")) as T;
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

function episodeRef(row: EpisodeRow) {
  return { videoId: row.id, title: row.title, number: row.number ?? undefined, date: row.date ?? undefined };
}

async function uploadFile(client: ConvexHttpClient, secret: string, path: string) {
  const uploadUrl = await client.mutation(api.soundboard.generateUploadUrl, { secret });
  const response = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": "audio/mpeg" }, body: readFileSync(path) });
  const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
  return storageId;
}

async function uploadClip(client: ConvexHttpClient, secret: string, clip: Clip, episode: EpisodeRow) {
  const storageId = await uploadFile(client, secret, join(SOUNDBOARD_DIR, "clips", clip.file));
  await client.mutation(api.soundboard.addClip, {
    secret,
    storageId,
    label: clip.label,
    loreSlug: clip.loreSlug,
    durationSeconds: clip.durationSeconds,
    episode: episodeRef(episode),
    startSeconds: Math.floor(clip.startMs / 1000),
    slug: clip.slug,
    rank: clip.rank,
    weight: clip.weight,
  });
}

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const args = process.argv.slice(2);
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const secret = requireEnv("IMPORT_SECRET");
  const clips = readJson<Clip[]>(join(SOUNDBOARD_DIR, "manifest.json"));
  const episodes = new Map(readJson<EpisodeRow[]>(join(ROOT, "data", "episodes.json")).map((row) => [row.id, row]));
  if (args.includes("--replace")) {
    const { deleted } = await client.mutation(api.soundboard.clearClips, { secret });
    console.log(`removed ${deleted} old clips`);
  }
  for (const clip of clips) {
    const episode = episodes.get(clip.videoId);
    if (episode) {
      await uploadClip(client, secret, clip, episode);
      console.log(`uploaded ${clip.file}`);
    }
  }
  if (args.includes("--enable")) {
    await client.mutation(api.soundboard.setEnabled, { secret, enabled: true });
  }
  console.log(`${clips.length} clips uploaded, ${args.includes("--enable") ? "enabled" : "disabled"}`);
}

await main();
