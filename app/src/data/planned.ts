import { useEffect, useMemo, useState } from "react";
import { pick, seededRandom, shuffled } from "../lib/random.ts";
import { useLatestEpisodes, useSearch } from "./archive.ts";
import { FAQ_STUB } from "./stubs/faq.ts";
import type {
  Appearance,
  FaqEntry,
  GameEpisode,
  LoreEntry,
  LoreForEpisode,
  LoreOccurrence,
  NextEpisodeEstimate,
  Person,
  PhraseCount,
  PhraseStat,
  QuizQuote,
  Quote,
  SoundClip,
  TimelineEvent,
  VaultItem,
  VaultKind,
  VaultSubmission,
} from "./types.ts";

type LoreRecord = { entry: LoreEntry; occurrences: LoreOccurrence[] };
type PersonRecord = { person: Person; appearances: Appearance[] };

const STUB_FILES = {
  lore: () => import("./stubs/lore.json?raw"),
  people: () => import("./stubs/people.json?raw"),
  timeline: () => import("./stubs/timeline.json?raw"),
  quotes: () => import("./stubs/quotes.json?raw"),
  gamePool: () => import("./stubs/game-pool.json?raw"),
  published: () => import("./stubs/published.json?raw"),
  phrasesTop: () => import("./stubs/phrases-top.json?raw"),
  soundboardPreview: () => import("./stubs/soundboard-preview.json?raw"),
};

type StubName = keyof typeof STUB_FILES;

const cache = new Map<StubName, Promise<unknown>>();

function loadStub<T>(name: StubName): Promise<T> {
  if (!cache.has(name)) {
    cache.set(name, STUB_FILES[name]().then((module) => JSON.parse(module.default)));
  }
  return cache.get(name) as Promise<T>;
}

function useStub<T>(name: StubName) {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let active = true;
    void loadStub<T>(name).then((loaded) => {
      if (active) {
        setValue(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [name]);
  return value;
}

const RELEASE_WEEKDAYS = [1, 2, 3, 4, 5];
const RELEASE_TIME = "18:00";
const DAY_MS = 86_400_000;

function atTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const copy = new Date(date);
  copy.setHours(hours, minutes, 0, 0);
  return copy;
}

function nextRelease(now: number, weekdays: number[], time: string) {
  const candidates = Array.from({ length: 8 }, (_, offset) => atTime(new Date(now + offset * DAY_MS), time));
  return candidates.find((candidate) => weekdays.includes(candidate.getDay()) && candidate.getTime() > now)?.getTime() ?? null;
}

export function useNextEpisodeEstimate(): NextEpisodeEstimate | undefined {
  const latest = useLatestEpisodes(1)?.[0];
  const published = useStub<Array<{ videoId: string; publishedAt: number }>>("published");
  return useMemo(() => {
    if (!latest || !published) {
      return undefined;
    }
    const exact = published.find((item) => item.videoId === latest.videoId)?.publishedAt;
    const publishedAt = exact ?? atTime(new Date(`${latest.date}T12:00:00`), RELEASE_TIME).getTime();
    const episode = { videoId: latest.videoId, title: latest.title, number: latest.number, date: latest.date };
    return {
      latest: { ...episode, publishedAt },
      nextAt: nextRelease(Date.now(), RELEASE_WEEKDAYS, RELEASE_TIME),
      weekdays: RELEASE_WEEKDAYS,
      typicalTime: RELEASE_TIME,
      confidence: "medium",
      sampleSize: published.length,
    };
  }, [latest, published]);
}

export function useQuoteSample(count: number, seed: number) {
  const quotes = useStub<Quote[]>("quotes");
  return useMemo(() => (quotes ? shuffled(quotes, seededRandom(seed)).slice(0, count) : undefined), [quotes, count, seed]);
}

export function useQuizQuote(seed: number): QuizQuote | undefined {
  const quotes = useStub<Quote[]>("quotes");
  const pool = useStub<GameEpisode[]>("gamePool");
  return useMemo(() => {
    if (!quotes || !pool) {
      return undefined;
    }
    const random = seededRandom(seed);
    const quote = pick(quotes, random);
    const others = shuffled(pool.filter((episode) => episode.videoId !== quote.episode.videoId), random).slice(0, 3);
    return { quote, options: shuffled([quote.episode, ...others], random) };
  }, [quotes, pool, seed]);
}

export function useLoreList(kind?: LoreEntry["kind"]) {
  const records = useStub<LoreRecord[]>("lore");
  return useMemo(
    () => records?.map((record) => record.entry).filter((entry) => !kind || entry.kind === kind).sort((a, b) => a.rank - b.rank),
    [records, kind],
  );
}

export function useLoreEntry(slug: string) {
  const records = useStub<LoreRecord[]>("lore");
  return records ? (records.find((record) => record.entry.slug === slug) ?? null) : undefined;
}

export function useLoreForEpisode(videoId: string): LoreForEpisode[] | undefined {
  const records = useStub<LoreRecord[]>("lore");
  return useMemo(
    () =>
      records?.flatMap(({ entry, occurrences }) => {
        const hit = occurrences.find((occurrence) => occurrence.episode.videoId === videoId);
        return hit ? [{ slug: entry.slug, name: entry.name, tier: entry.tier, startSeconds: hit.startSeconds }] : [];
      }),
    [records, videoId],
  );
}

export function usePeopleList() {
  const records = useStub<PersonRecord[]>("people");
  return useMemo(() => records?.map((record) => record.person), [records]);
}

export function usePerson(slug: string) {
  const records = useStub<PersonRecord[]>("people");
  return records ? (records.find((record) => record.person.slug === slug) ?? null) : undefined;
}

export function useTimeline() {
  return useStub<TimelineEvent[]>("timeline");
}

export function useGamePool() {
  return useStub<GameEpisode[]>("gamePool");
}

export function usePhrasesTop() {
  return useStub<PhraseStat[]>("phrasesTop");
}

function countPhrase(text: string, phrase: string) {
  return text.toLowerCase().split(phrase.toLowerCase()).length - 1;
}

function foldPhrase(value: string) {
  return value.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

export function usePhraseCount(phrase: string): PhraseCount | undefined {
  const result = useSearch(phrase);
  const top = usePhrasesTop();
  return useMemo(() => {
    const known = top?.find((item) => foldPhrase(item.phrase) === foldPhrase(phrase));
    if (known) {
      return { phrase, segmentCount: known.count, episodeCount: known.episodeCount, capped: false };
    }
    if (!result) {
      return undefined;
    }
    const exact = result.segments.filter((segment) => segment.match === "phrase");
    return {
      phrase,
      segmentCount: exact.reduce((sum, segment) => sum + Math.max(1, countPhrase(segment.text, phrase)), 0),
      episodeCount: new Set(exact.map((segment) => segment.episode?.videoId)).size,
      capped: result.segments.length >= 40,
    };
  }, [result, top, phrase]);
}

export function useSoundboard(): SoundClip[] | undefined {
  return [];
}

export function useSoundboardPreview() {
  return useStub<SoundClip[]>("soundboardPreview");
}

const VAULT_STUB: VaultItem[] = [];

export function useVaultApproved(kind: VaultKind | null): VaultItem[] | undefined {
  return VAULT_STUB.filter((item) => !kind || item.kind === kind);
}

async function submitToVaultStub(_submission: VaultSubmission): Promise<{ status: "pending" }> {
  throw new Error("Skarbiec jeszcze nie przyjmuje zgłoszeń. Wróć za chwilę.");
}

export function useVaultSubmit() {
  return submitToVaultStub;
}

export function useFaq(): FaqEntry[] | undefined {
  return FAQ_STUB;
}
