export type EpisodeRef = { videoId: string; title: string; number?: number; date?: string };

export type NextEpisodeEstimate = {
  latest: EpisodeRef & { publishedAt: number };
  nextAt: number | null;
  weekdays: number[];
  typicalTime: string;
  confidence: string;
  sampleSize: number;
};

export type LoreEntry = {
  slug: string;
  name: string;
  aliases: string[];
  kind: "joke" | "topic";
  description: string;
  origin: string;
  tier: number;
  count: number;
  episodeCount: number;
  rank: number;
  first: { episode: EpisodeRef; startSeconds: number | null };
  lastSeen: { episode: EpisodeRef; startSeconds: number | null };
  recentCount: number;
  homeRank: number;
};

export type LoreOccurrence = { episode: EpisodeRef; startSeconds: number | null; text: string };

export type LoreForEpisode = Pick<LoreEntry, "slug" | "name" | "tier"> & { startSeconds: number | null };

export type PersonRole = "host" | "guest" | "mentioned";

export type Person = {
  slug: string;
  name: string;
  aliases: string[];
  role: PersonRole;
  description?: string;
  episodeCount: number;
  firstDate?: string;
  lastDate?: string;
};

export type Appearance = { episode: EpisodeRef; role: PersonRole; startSeconds: number | null };

export type TimelineEvent = {
  date: string;
  endDate?: string;
  kind: "start" | "era" | "cast" | "notable" | "gap";
  title: string;
  description: string;
  episode?: EpisodeRef;
  moments?: Array<{ episode: EpisodeRef; startSeconds: number | null }>;
  uncertain: boolean;
};

export type Quote = { _id: string; text: string; episode: EpisodeRef; startSeconds: number };

export type QuizQuote = { quote: Quote; options: EpisodeRef[] };

export type PhraseStat = {
  slug: string;
  phrase: string;
  count: number;
  episodeCount: number;
  byYear: Array<{ year: number; count: number }>;
};

export type PhraseCount = { phrase: string; segmentCount: number; episodeCount: number; capped: boolean };

export type SoundClip = {
  _id: string;
  label: string;
  loreSlug?: string;
  url: string;
  durationSeconds: number;
  episode: EpisodeRef;
  startSeconds: number;
};

export type VaultKind = "meme" | "fanart";

export type VaultItem = {
  _id: string;
  url: string | null;
  title: string;
  kind: VaultKind;
  author?: string;
  authorHash?: string;
  createdAt: number;
  loreSlug?: string;
  videoId?: string;
};

export type PickedImage = { uri: string; mimeType: string };

export type VaultSubmission = { image: PickedImage; title: string; kind: VaultKind; author?: string; loreSlug?: string };

export type FaqEntry = {
  question: string;
  answer: string;
  sourceUrl: string;
  sourceTitle: string;
  moreSources?: Array<{ url: string; title: string }>;
};

export type GameEpisode = { videoId: string; title: string; number: number | null; date: string; viewCount: number };
