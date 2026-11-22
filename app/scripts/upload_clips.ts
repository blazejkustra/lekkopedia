import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import type { Id } from "../convex/_generated/dataModel.js";

const ROOT = join(import.meta.dirname, "..", "..");
const SOUNDBOARD_DIR = join(ROOT, "meta", "soundboard");
const UPLOADED_PATH = join(SOUNDBOARD_DIR, "uploaded.json");

type Clip = { videoId: string; startMs: number; endMs: number; label: string; loreSlug: string; file: string };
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

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const secret = requireEnv("IMPORT_SECRET");
  const clips = readJson<Clip[]>(join(SOUNDBOARD_DIR, "manifest.json"));
  const episodes = new Map(readJson<EpisodeRow[]>(join(ROOT, "data", "episodes.json")).map((row) => [row.id, row]));
  const uploaded = existsSync(UPLOADED_PATH) ? readJson<string[]>(UPLOADED_PATH) : [];
  for (const clip of clips.filter((clip) => !uploaded.includes(clip.file))) {
    const episode = episodes.get(clip.videoId);
    if (!episode) {
      continue;
    }
    const storageId = await uploadFile(client, secret, join(SOUNDBOARD_DIR, "clips", clip.file));
    await client.mutation(api.soundboard.addClip, {
      secret,
      storageId,
      label: clip.label,
      loreSlug: clip.loreSlug,
      durationSeconds: (clip.endMs - clip.startMs) / 1000,
      episode: episodeRef(episode),
      startSeconds: Math.floor(clip.startMs / 1000),
    });
    uploaded.push(clip.file);
    writeFileSync(UPLOADED_PATH, JSON.stringify(uploaded, null, 1));
    console.log(`uploaded ${clip.file}`);
  }
  console.log(`${uploaded.length} clips uploaded, all disabled`);
}

await main();
