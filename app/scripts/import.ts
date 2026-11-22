import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import type { Id } from "../convex/_generated/dataModel.js";

const DATA_ROOT = join(import.meta.dirname, "..", "..");
const SEGMENT_BATCH = 200;

type EpisodeRow = {
  id: string;
  number: number | null;
  title: string;
  date: string | null;
  duration_seconds: number;
  has_subs: boolean;
  has_outline: boolean;
  view_count: number | null;
  published_at: number | null;
  has_thumbnail: boolean;
};

type Outline = {
  summary: string;
  topics: Array<{ start_seconds: number; title: string; summary_1_sentence: string; tags: string[] }>;
  people_mentioned: string[];
  running_jokes: string[];
  quotes: Array<{ start_seconds: number; text: string }>;
};

type Transcript = {
  segments: Array<{ start_seconds: number; end_seconds: number; text: string }>;
};

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf-8")) as T;
}

function readOptionalJson<T>(path: string): T | null {
  return existsSync(path) ? readJson<T>(path) : null;
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name} in app/.env.local`);
  }
  return value;
}

function uniqueTags(outline: Outline) {
  return [...new Set(outline.topics.flatMap((topic) => topic.tags))];
}

function episodeArgs(row: EpisodeRow, outline: Outline | null) {
  return {
    videoId: row.id,
    number: row.number ?? undefined,
    title: row.title,
    date: row.date ?? undefined,
    durationSeconds: row.duration_seconds,
    summary: outline?.summary,
    people: outline?.people_mentioned ?? [],
    tags: outline ? uniqueTags(outline) : [],
    runningJokes: outline?.running_jokes ?? [],
    quotes: (outline?.quotes ?? []).map((quote) => ({ startSeconds: quote.start_seconds, text: quote.text })),
    hasTranscript: row.has_subs,
    viewCount: row.view_count ?? undefined,
    publishedAt: row.published_at ?? undefined,
    hasThumbnail: row.has_thumbnail,
  };
}

function topicArgs(outline: Outline | null) {
  return (outline?.topics ?? []).map((topic) => ({
    startSeconds: topic.start_seconds,
    title: topic.title,
    summary: topic.summary_1_sentence,
    tags: topic.tags,
  }));
}

function segmentArgs(transcript: Transcript) {
  return transcript.segments.map((segment) => ({
    startSeconds: segment.start_seconds,
    endSeconds: segment.end_seconds,
    text: segment.text,
  }));
}

function hashOf(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

class Importer {
  client: ConvexHttpClient;
  secret: string;
  force: boolean;

  constructor(client: ConvexHttpClient, secret: string, force: boolean) {
    this.client = client;
    this.secret = secret;
    this.force = force;
  }

  async importEpisode(row: EpisodeRow) {
    const outline = readOptionalJson<Outline>(join(DATA_ROOT, "outlines", `${row.id}.json`));
    const transcript = readOptionalJson<Transcript>(join(DATA_ROOT, "data", "transcripts", `${row.id}.json`));
    const { episodeId, transcriptHash } = await this.client.mutation(api.importer.upsertEpisode, {
      secret: this.secret,
      episode: episodeArgs(row, outline),
      topics: topicArgs(outline),
    });
    const segments = transcript ? segmentArgs(transcript) : [];
    const newHash = hashOf(segments);
    if (!this.force && newHash === transcriptHash) {
      return { topics: outline?.topics.length ?? 0, segments: 0 };
    }
    await this.clearSegments(episodeId);
    for (const batch of chunk(segments, SEGMENT_BATCH)) {
      await this.client.mutation(api.importer.insertSegments, { secret: this.secret, episodeId, segments: batch });
    }
    await this.client.mutation(api.importer.markTranscriptComplete, {
      secret: this.secret,
      episodeId,
      transcriptHash: newHash,
    });
    return { topics: outline?.topics.length ?? 0, segments: segments.length };
  }

  async clearSegments(episodeId: Id<"episodes">) {
    let deleted = 1;
    while (deleted > 0) {
      const result = await this.client.mutation(api.importer.clearSegments, { secret: this.secret, episodeId });
      deleted = result.deleted;
    }
  }
}

function selectRows(rows: EpisodeRow[], ids: string[]) {
  if (ids.length > 0) {
    const wanted = new Set(ids);
    return rows.filter((row) => wanted.has(row.id));
  }
  return rows.filter((row) => row.has_subs || row.has_outline);
}

async function main() {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env.local"));
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const ids = args.filter((arg) => !arg.startsWith("--"));
  const client = new ConvexHttpClient(requireEnv("VITE_CONVEX_URL"));
  const importer = new Importer(client, requireEnv("IMPORT_SECRET"), force);

  const rows = selectRows(readJson<EpisodeRow[]>(join(DATA_ROOT, "data", "episodes.json")), ids);
  const totals = { episodes: 0, topics: 0, segments: 0 };
  for (const row of rows) {
    const result = await importer.importEpisode(row);
    totals.episodes += 1;
    totals.topics += result.topics;
    totals.segments += result.segments;
    console.log(`${row.id} topics=${result.topics} segments=${result.segments}`);
  }
  console.log(`done: ${totals.episodes} episodes, ${totals.topics} topics, ${totals.segments} segments written`);
}

await main();
