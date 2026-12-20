import type { LoreEntry } from "@/data/types";

export type LoreKind = LoreEntry["kind"];

export const KIND_LABELS: Record<LoreKind, string> = { joke: "Żarty i powiedzonka", topic: "Tematy, które wracają" };

export const KINDS = Object.keys(KIND_LABELS) as LoreKind[];

export function foldName(value: string) {
  return value.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

export function matchesQuery(entry: LoreEntry, query: string) {
  const needle = foldName(query.trim());
  return !needle || [entry.name, ...entry.aliases].some((name) => foldName(name).includes(needle));
}

export function byLastSeen(a: LoreEntry, b: LoreEntry) {
  return (b.lastSeen.episode.date ?? "").localeCompare(a.lastSeen.episode.date ?? "");
}
