import { query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

const TIME_ZONE = "Europe/Warsaw";
const WINDOW_DAYS = 183;
const DAY_MS = 24 * 60 * 60 * 1000;
const RELEASE_DAY_SHARE = 0.1;
const ON_TIME_MINUTES = 90;
const RECENT_LIMIT = 300;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Published = Doc<"episodes"> & { publishedAt: number };

function warsawParts(timestamp: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(timestamp));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    weekday: WEEKDAYS.indexOf(get("weekday")),
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

function warsawOffsetMs(timestamp: number) {
  const parts = warsawParts(timestamp);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, 0, parts.minutes);
  return asUtc - (timestamp - (timestamp % 60000));
}

function warsawTimeToUtc(year: number, month: number, day: number, minutes: number) {
  const guess = Date.UTC(year, month - 1, day, 0, minutes);
  return guess - warsawOffsetMs(guess);
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function formatMinutes(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function releaseWeekdays(episodes: Published[]) {
  const counts = new Array(7).fill(0);
  for (const episode of episodes) {
    counts[warsawParts(episode.publishedAt).weekday] += 1;
  }
  return counts.flatMap((count, weekday) => (count >= episodes.length * RELEASE_DAY_SHARE ? [weekday] : []));
}

function nextSlot(after: number, weekdays: number[], minutes: number) {
  for (let offset = 0; offset <= 14; offset += 1) {
    const day = warsawParts(after + offset * DAY_MS);
    const slot = warsawTimeToUtc(day.year, day.month, day.day, minutes);
    if (weekdays.includes(day.weekday) && slot > after) {
      return slot;
    }
  }
  return null;
}

function confidenceOf(episodes: Published[], weekdays: number[], minutes: number) {
  const onSchedule = episodes.filter((episode) => {
    const parts = warsawParts(episode.publishedAt);
    return weekdays.includes(parts.weekday) && Math.abs(parts.minutes - minutes) <= ON_TIME_MINUTES;
  });
  const share = onSchedule.length / episodes.length;
  return share >= 0.8 ? "high" : share >= 0.5 ? "medium" : "low";
}

function episodeRef(episode: Doc<"episodes">) {
  return { videoId: episode.videoId, title: episode.title, number: episode.number, date: episode.date };
}

export const nextEpisodeEstimate = query({
  args: {},
  handler: async (ctx) => {
    const recent = await ctx.db.query("episodes").withIndex("by_date").order("desc").take(RECENT_LIMIT);
    const published = recent.filter((episode): episode is Published => episode.publishedAt !== undefined);
    const latest = published[0];
    if (!latest) {
      return null;
    }
    const window = published.filter((episode) => episode.publishedAt >= latest.publishedAt - WINDOW_DAYS * DAY_MS);
    const weekdays = releaseWeekdays(window);
    const minutes = median(window.map((episode) => warsawParts(episode.publishedAt).minutes));
    return {
      latest: { ...episodeRef(latest), publishedAt: latest.publishedAt },
      nextAt: nextSlot(latest.publishedAt, weekdays, minutes),
      weekdays,
      typicalTime: formatMinutes(minutes),
      confidence: confidenceOf(window, weekdays, minutes),
      sampleSize: window.length,
    };
  },
});
