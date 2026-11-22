export const CHLOPA_ORIGIN = {
  videoId: "EyRSxSiqfi0",
  seconds: 410,
  title: "Poradnik bezpieczeństwa - wideorecenzja",
  date: "2026-02-18",
};

const TIER_NAMES: Record<number, string> = {
  5: "Legenda LS",
  4: "Kultowe",
  3: "Mocno znane",
  2: "Średnio znane",
  1: "Lekko znane",
};

export const TIERS_DESCENDING = [5, 4, 3, 2, 1];

export function tierName(tier: number) {
  return TIER_NAMES[tier] ?? "Lekko znane";
}

export const ARCHIVE_STATS = { videos: 2852, episodes: 2825, hours: 551, since: 2011 };

