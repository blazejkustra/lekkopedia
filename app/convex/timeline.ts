import { query } from "./_generated/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const events = await ctx.db.query("timelineEvents").withIndex("by_date").collect();
    return events.map(({ _id, _creationTime, ...fields }) => fields);
  },
});
