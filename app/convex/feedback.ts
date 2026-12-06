import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { consumeGlobalLimit } from "./rateLimits";
import { feedbackStatus } from "./schema";

const MIN_TEXT = 5;
const MAX_TEXT = 2000;
const MAX_CONTACT = 120;
const MAX_PATH = 200;
const SUBMISSIONS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;
const LIST_LIMIT = 200;

function assertAdmin(secret: string) {
  const expected = process.env.VAULT_ADMIN_SECRET;
  if (!expected || secret !== expected) {
    throw new Error("Invalid admin secret");
  }
}

async function recentCount(ctx: MutationCtx, clientKey: string) {
  const since = Date.now() - HOUR_MS;
  const recent = await ctx.db
    .query("feedback")
    .withIndex("by_client_created", (q) => q.eq("clientKey", clientKey).gte("createdAt", since))
    .collect();
  return recent.length;
}

export const submit = mutation({
  args: {
    clientKey: v.string(),
    text: v.string(),
    contact: v.optional(v.string()),
    path: v.string(),
    website: v.optional(v.string()),
  },
  handler: async (ctx, { clientKey, text, contact, path, website }) => {
    if (website) {
      return { status: "received" as const };
    }
    const trimmed = text.trim();
    if (trimmed.length < MIN_TEXT) {
      throw new Error("Napisz trochę więcej, chociaż kilka słów.");
    }
    if (trimmed.length > MAX_TEXT) {
      throw new Error(`Zgłoszenie może mieć najwyżej ${MAX_TEXT} znaków.`);
    }
    if ((await recentCount(ctx, clientKey)) >= SUBMISSIONS_PER_HOUR) {
      throw new Error("Limit zgłoszeń: spróbuj za godzinę.");
    }
    await consumeGlobalLimit(ctx, "feedback", "Limit zgłoszeń: spróbuj za godzinę.");
    await ctx.db.insert("feedback", {
      text: trimmed,
      contact: contact?.trim().slice(0, MAX_CONTACT) || undefined,
      path: path.slice(0, MAX_PATH),
      status: "new",
      clientKey: clientKey.slice(0, 64),
      createdAt: Date.now(),
    });
    return { status: "received" as const };
  },
});

export const list = query({
  args: { secret: v.string(), status: feedbackStatus },
  handler: async (ctx, { secret, status }) => {
    assertAdmin(secret);
    const items = await ctx.db
      .query("feedback")
      .withIndex("by_status_created", (q) => q.eq("status", status))
      .order("desc")
      .take(LIST_LIMIT);
    return items.map(({ _id, text, contact, path, status: itemStatus, createdAt }) => ({ _id, text, contact, path, status: itemStatus, createdAt }));
  },
});

export const setStatus = mutation({
  args: { secret: v.string(), id: v.id("feedback"), status: feedbackStatus },
  handler: async (ctx, { secret, id, status }) => {
    assertAdmin(secret);
    if (!(await ctx.db.get(id))) {
      throw new Error("Nie ma takiego zgłoszenia");
    }
    await ctx.db.patch(id, { status });
    return { id, status };
  },
});

export const remove = mutation({
  args: { secret: v.string(), id: v.id("feedback") },
  handler: async (ctx, { secret, id }) => {
    assertAdmin(secret);
    await ctx.db.delete(id);
    return { id };
  },
});
