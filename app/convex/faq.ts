import { query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const entries = await ctx.db.query("faq").withIndex("by_order").collect();
    return entries.map(({ question, answer, sourceUrl, sourceTitle, moreSources }) => ({
      question,
      answer,
      sourceUrl,
      sourceTitle,
      moreSources,
    }));
  },
});
