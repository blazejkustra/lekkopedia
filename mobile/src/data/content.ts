import { useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { Id } from "../../../app/convex/_generated/dataModel";
import { clientKey } from "@/lib/clientKey";
import { api } from "@/lib/convex";
import { seededRandom } from "@/lib/random";
import { sampleByRecency } from "@/lib/recency";
import { SITE_URL } from "@/lib/site";
import type { GameEpisode, PickedImage, VaultKind, VaultSubmission } from "./types";

const QUOTE_POOL = 50;
const PEOPLE_LIMIT = 1000;
const VAULT_PAGE = 24;
const GAME_POOL_URL = `${SITE_URL}/data/game-pool.json`;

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

let gamePoolRequest: Promise<GameEpisode[]> | null = null;

function loadGamePool() {
  gamePoolRequest ??= fetch(GAME_POOL_URL)
    .then((response) => response.json() as Promise<GameEpisode[]>)
    .catch((error: unknown) => {
      gamePoolRequest = null;
      throw error;
    });
  return gamePoolRequest;
}

export function useGamePool() {
  const [pool, setPool] = useState<GameEpisode[]>();
  useEffect(() => {
    let active = true;
    loadGamePool()
      .then((loaded) => {
        if (active) {
          setPool(loaded);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return pool;
}

export function useVaultApproved(kind: VaultKind | null) {
  const { results, status, loadMore } = usePaginatedQuery(api.vault.listApproved, kind ? { kind } : {}, { initialNumItems: VAULT_PAGE });
  return {
    items: status === "LoadingFirstPage" ? undefined : results,
    canLoadMore: status === "CanLoadMore",
    loadMore: () => loadMore(VAULT_PAGE),
  };
}

async function uploadImage(uploadUrl: string, image: PickedImage) {
  const file = await fetch(image.uri);
  const response = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": image.mimeType }, body: await file.blob() });
  if (!response.ok) {
    throw new Error("Nie udało się wysłać pliku. Spróbuj jeszcze raz.");
  }
  const { storageId } = (await response.json()) as { storageId: Id<"_storage"> };
  return storageId;
}

export function useVaultSubmit() {
  const generateUploadUrl = useMutation(api.vault.generateUploadUrl);
  const submit = useMutation(api.vault.submit);
  return async ({ image, ...fields }: VaultSubmission) => {
    const key = clientKey();
    const uploadUrl = await generateUploadUrl({ clientKey: key });
    const storageId = await uploadImage(uploadUrl, image);
    return await submit({ clientKey: key, storageId, ...fields });
  };
}

export function useVaultReport() {
  const report = useMutation(api.vault.report);
  return (itemId: string, reason: string) => report({ clientKey: clientKey(), itemId: itemId as Id<"vaultItems">, reason });
}

export function useFeedbackSubmit() {
  const submit = useMutation(api.feedback.submit);
  return (text: string, contact: string) => submit({ clientKey: clientKey(), text, contact: contact.trim() || undefined, path: `aplikacja/${Platform.OS}` });
}
