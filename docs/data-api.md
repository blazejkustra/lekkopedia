# Data API (Convex)

Contract between the data side (`app/convex/`, importer, `scripts/`, `data/`) and the frontend (`app/src/`).
Status per item: **planned**, **dev** (deployed to dev Convex, usable), **changed** (shape changed, see note).
All text is Polish. Timestamps are seconds from the start of the video. `EpisodeRef` is used everywhere:

```ts
type EpisodeRef = { videoId: string; title: string; number?: number; date?: string } // date "YYYY-MM-DD"
```

## Static assets

**Thumbnails** (planned): `/thumbs/<videoId>-320.webp` and `/thumbs/<videoId>-640.webp`, 16:9 WebP served from `app/public/thumbs/`.
Missing for the 8 age-restricted videos (`meta/age_restricted.txt`); use a placeholder when `episodes.hasThumbnail` is false.

## Episodes

`episodes` gains fields (planned):

```ts
viewCount?: number          // from yt-dlp, refreshed by scripts/fetch_metadata
publishedAt?: number        // unix ms, exact publish time from yt-dlp
hasThumbnail: boolean
```

Existing queries `episodes.list`, `episodes.get`, `episodes.transcript`, `episodes.searchTitles` keep their shapes.

- `episodes.gamePool()` (planned) → `Array<EpisodeRef & { viewCount: number; publishedAt: number }>`, every episode with a view count, for higher or lower. About 2.8k rows, fetch once.

## Search

- `search.all({ term })` (planned change, same return shape). Matching becomes accent-insensitive: topics and segments get a folded field (lowercase, Polish letters folded, `ł` to `l`) and the search indexes use it. The `match` reranking stays. Returned `text`, `title`, `summary` are the original strings.

## Schedule

- `schedule.nextEpisodeEstimate()` (planned) →

```ts
{
  latest: EpisodeRef & { publishedAt: number };
  nextAt: number | null;        // unix ms of the estimated next release
  weekdays: number[];           // 0 = Sunday, release days seen in the last ~6 months
  typicalTime: string;          // "HH:MM" Europe/Warsaw
  confidence: "high" | "medium" | "low";
  sampleSize: number;           // episodes the estimate is based on
}
```

## Lore

Tiers are stored as numbers 1 to 5; display names live in the frontend (proposal below, pending the user).

| tier | count of episodes | proposed name |
| --- | --- | --- |
| 1 | 2-3 | Lekko znane |
| 2 | 4-7 | Średnio znane |
| 3 | 8-15 | Mocno znane |
| 4 | 16-30 | Kultowe |
| 5 | 31+ | Legenda LS |

```ts
type LoreEntry = {
  slug: string; name: string; aliases: string[];
  kind: "joke" | "topic";       // running joke, or a topic repeated across episodes
  description: string;          // "nie wiadomo" where the source is unknown
  origin: string;               // where it came from, or "nie wiadomo"
  tier: 1 | 2 | 3 | 4 | 5;
  count: number;                // occurrences
  episodeCount: number;
  rank: number;                 // 1 = most frequent within its kind
  first: { episode: EpisodeRef; startSeconds: number | null };
}
type LoreOccurrence = { episode: EpisodeRef; startSeconds: number | null; text: string }
```

- `lore.list({ kind?, tier?, limit? })` (planned) → `LoreEntry[]` sorted by `rank`.
- `lore.get({ slug })` (planned) → `{ entry: LoreEntry; occurrences: LoreOccurrence[] } | null`, occurrences oldest first.
- `lore.forEpisode({ videoId })` (planned) → `Array<Pick<LoreEntry, "slug" | "name" | "tier"> & { startSeconds: number | null }>`.

## People

```ts
type Person = {
  slug: string; name: string; aliases: string[];
  role: "host" | "guest" | "mentioned";   // highest role across the archive
  description?: string;                   // public professional context only
  episodeCount: number; firstDate?: string; lastDate?: string;
}
type Appearance = { episode: EpisodeRef; role: "host" | "guest" | "mentioned"; startSeconds: number | null }
```

- `people.list({ role?, limit? })` (planned) → `Person[]` sorted by `episodeCount` desc.
- `people.get({ slug })` (planned) → `{ person: Person; appearances: Appearance[] } | null`, newest first.

## Timeline

- `timeline.list()` (planned) →

```ts
Array<{
  date: string;                 // "YYYY-MM-DD", or "YYYY-MM" / "YYYY" when only that is known
  endDate?: string;             // for ranges (eras, gaps)
  kind: "start" | "era" | "cast" | "notable" | "gap";
  title: string; description: string;
  episode?: EpisodeRef;
  uncertain: boolean;
}>
```

## Quotes

```ts
type Quote = { _id: string; text: string; episode: EpisodeRef; startSeconds: number }
```

- `quotes.sample({ count, seed })` (planned) → `Quote[]`, `seed` is any number from the client (queries are deterministic, so pass a new seed to reshuffle). For the ticker and the wall.
- `quotes.quiz({ seed })` (planned) → `{ quote: Quote; options: EpisodeRef[] }` with 4 options, one correct (`quote.episode`).

## Phrases

- `phrases.top()` (planned) → `Array<{ slug: string; phrase: string; count: number; episodeCount: number; byYear: Array<{ year: number; count: number }> }>`, precomputed.
- `phrases.count({ phrase })` (planned, action) → `{ phrase: string; segmentCount: number; episodeCount: number; capped: boolean }`. Counts over the folded transcript text; `capped` is true when the result hit the search limit and is a lower bound.

## Soundboard

- `soundboard.list()` (planned) → `Array<{ _id: string; label: string; loreSlug?: string; url: string; durationSeconds: number; episode: EpisodeRef; startSeconds: number }>`.
  Returns only clips with `enabled: true`. Everything is disabled until the hosts consent, so expect an empty array in prod.

## Vault (community memes and fan art)

```ts
type VaultItem = { _id: string; url: string; title: string; kind: "meme" | "fanart"; author?: string; createdAt: number; loreSlug?: string; videoId?: string }
```

- `vault.generateUploadUrl({ clientKey })` (planned, mutation) → `string`. `clientKey` is a random id the browser keeps in localStorage; used for rate limiting (5 uploads per hour).
- `vault.submit({ clientKey, storageId, title, kind, author?, loreSlug?, videoId? })` (planned, mutation) → `{ status: "pending" }`. Rejects non-images (`image/png`, `image/jpeg`, `image/webp`, `image/gif` only) and files over 5 MB; the stored file is deleted on rejection.
- `vault.listApproved({ paginationOpts, kind? })` (planned) → paginated `VaultItem`, newest first.
- Moderation is admin only (`VAULT_ADMIN_SECRET`), through `scripts/vault_admin.ts`; no frontend needed.

## FAQ

- `faq.list()` (planned) → `Array<{ question: string; answer: string; sourceUrl: string; sourceTitle: string }>`.
