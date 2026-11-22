import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { personRole } from "./schema";

const DEFAULT_LIMIT = 200;

function publicPerson(person: Doc<"people">) {
  const { _id, _creationTime, ...fields } = person;
  return fields;
}

export const list = query({
  args: { role: v.optional(personRole), limit: v.optional(v.number()) },
  handler: async (ctx, { role, limit }) => {
    const ordered = role
      ? ctx.db.query("people").withIndex("by_role_episode_count", (q) => q.eq("role", role))
      : ctx.db.query("people").withIndex("by_episode_count");
    const people = await ordered.order("desc").take(limit ?? DEFAULT_LIMIT);
    return people.map(publicPerson);
  },
});

export const get = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const person = await ctx.db.query("people").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
    if (!person) {
      return null;
    }
    const appearances = await ctx.db
      .query("personAppearances")
      .withIndex("by_person_date", (q) => q.eq("personSlug", slug))
      .order("desc")
      .collect();
    return {
      person: publicPerson(person),
      appearances: appearances.map(({ episode, role, startSeconds }) => ({ episode, role, startSeconds })),
    };
  },
});
