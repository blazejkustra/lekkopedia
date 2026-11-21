import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

const TOPIC_LIMIT = 20;
const SEGMENT_LIMIT = 40;

async function loadEpisodes(ctx: QueryCtx, ids: Array<Id<"episodes">>) {
  const unique = [...new Set(ids)];
  const episodes = await Promise.all(unique.map((id) => ctx.db.get(id)));
  const byId = new Map<Id<"episodes">, Doc<"episodes">>();
  for (const episode of episodes) {
    if (episode) {
      byId.set(episode._id, episode);
    }
  }
  return byId;
}

function episodeSummary(episode: Doc<"episodes"> | undefined) {
  if (!episode) {
    return null;
  }
  return { videoId: episode.videoId, title: episode.title, number: episode.number, date: episode.date };
}

export const all = query({
  args: { term: v.string() },
  handler: async (ctx, { term }) => {
    const trimmed = term.trim();
    if (trimmed.length < 2) {
      return { topics: [], segments: [] };
    }
    const topics = await ctx.db
      .query("topics")
      .withSearchIndex("search_text", (q) => q.search("searchText", trimmed))
      .take(TOPIC_LIMIT);
    const segments = await ctx.db
      .query("transcriptSegments")
      .withSearchIndex("search_text", (q) => q.search("text", trimmed))
      .take(SEGMENT_LIMIT);
    const episodes = await loadEpisodes(ctx, [
      ...topics.map((topic) => topic.episodeId),
      ...segments.map((segment) => segment.episodeId),
    ]);
    return {
      topics: topics.map((topic) => ({
        _id: topic._id,
        startSeconds: topic.startSeconds,
        title: topic.title,
        summary: topic.summary,
        episode: episodeSummary(episodes.get(topic.episodeId)),
      })),
      segments: segments.map((segment) => ({
        _id: segment._id,
        startSeconds: segment.startSeconds,
        text: segment.text,
        episode: episodeSummary(episodes.get(segment.episodeId)),
      })),
    };
  },
});
