import { useEffect, useMemo, useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { seededRandom } from "../lib/random.ts";
import { sampleByRecency } from "../lib/recency.ts";
import { readStored, writeStored } from "../lib/storage.ts";
import type { GameEpisode, VaultKind, VaultSubmission } from "./types.ts";

const QUOTE_POOL = 50;
const PEOPLE_LIMIT = 1000;
const VAULT_PAGE = 24;
const CLIENT_KEY = "lekkopedia-skarbiec-klucz";
const GAME_POOL_URL = "/data/game-pool.json";

export function useNextEpisodeEstimate() {
  return useQuery(api.schedule.nextEpisodeEstimate, {});
}

export function useQuoteSample(count: number, seed: number, weightRecent = false) {
  const quotes = useQuery(api.quotes.sample, { count: weightRecent ? QUOTE_POOL : count, seed });
  return useMemo(() => {
    if (!quotes) {
      return undefined;
    }
    return weightRecent ? sampleByRecency(quotes, (quote) => quote.episode.date, count, seededRandom(Math.floor(seed * 1e9))) : quotes;
  }, [quotes, count, seed, weightRecent]);
}

export function useQuizQuote(seed: number) {
  return useQuery(api.quotes.quiz, { seed }) ?? undefined;
}

export function usePeopleList() {
  return useQuery(api.people.list, { limit: PEOPLE_LIMIT });
}

export function usePerson(slug: string) {
  return useQuery(api.people.get, { slug });
}

export function useTimeline() {
  return useQuery(api.timeline.list, {});
}

export function useFaq() {
  return useQuery(api.faq.list, {});
}

export function usePhrasesTop() {
  return useQuery(api.phrases.top, {});
}

export function usePhraseCount(phrase: string) {
  const trimmed = phrase.trim();
  return useQuery(api.phrases.count, trimmed.length < 2 ? "skip" : { phrase: trimmed });
}

export function useSoundboard() {
  return useQuery(api.soundboard.list, {});
}

let gamePoolRequest: Promise<GameEpisode[]> | null = null;

function loadGamePool() {
  gamePoolRequest ??= fetch(GAME_POOL_URL).then((response) => response.json() as Promise<GameEpisode[]>);
  return gamePoolRequest;
}

export function useGamePool() {
  const [pool, setPool] = useState<GameEpisode[]>();
  useEffect(() => {
    let active = true;
    void loadGamePool().then((loaded) => {
      if (active) {
        setPool(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  return pool;
}

export function useVaultApproved(kind: VaultKind | null) {
  const { results, status } = usePaginatedQuery(api.vault.listApproved, kind ? { kind } : {}, { initialNumItems: VAULT_PAGE });
  return status === "LoadingFirstPage" ? undefined : results;
}

export function clientKey() {
  const stored = readStored(CLIENT_KEY);
  if (stored) {
    return stored;
  }
  const created = crypto.randomUUID();
  writeStored(CLIENT_KEY, created);
  return created;
}

async function uploadFile(uploadUrl: string, file: File) {
  const response = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": file.type }, body: file });
  if (!response.ok) {
    throw new Error("Nie udało się wysłać pliku. Spróbuj jeszcze raz.");
  }
  const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
  return storageId;
}

export function useVaultSubmit() {
  const generateUploadUrl = useMutation(api.vault.generateUploadUrl);
  const submit = useMutation(api.vault.submit);
  return async ({ file, ...fields }: VaultSubmission) => {
    const key = clientKey();
    const uploadUrl = await generateUploadUrl({ clientKey: key });
    const storageId = await uploadFile(uploadUrl, file);
    return await submit({ clientKey: key, storageId, ...fields });
  };
}
