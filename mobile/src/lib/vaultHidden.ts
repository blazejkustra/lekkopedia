import { useSyncExternalStore } from "react";
import { readStored, writeStored } from "./storage";

const HIDDEN_ITEMS = "skarbiec-ukryte";
const BLOCKED_AUTHORS = "skarbiec-zablokowani";

type HiddenVault = { items: string[]; authors: string[] };

function readList(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(readStored(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((value) => typeof value === "string") : [];
  } catch {
    return [];
  }
}

let hidden: HiddenVault = { items: readList(HIDDEN_ITEMS), authors: readList(BLOCKED_AUTHORS) };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(next: HiddenVault) {
  hidden = next;
  writeStored(HIDDEN_ITEMS, JSON.stringify(next.items));
  writeStored(BLOCKED_AUTHORS, JSON.stringify(next.authors));
  listeners.forEach((listener) => listener());
}

export function hideItem(id: string) {
  if (!hidden.items.includes(id)) {
    update({ ...hidden, items: [...hidden.items, id] });
  }
}

export function blockAuthor(authorHash: string) {
  if (!hidden.authors.includes(authorHash)) {
    update({ ...hidden, authors: [...hidden.authors, authorHash] });
  }
}

export function useHiddenVault() {
  return useSyncExternalStore(subscribe, () => hidden);
}

export function isHidden({ _id, authorHash }: { _id: string; authorHash?: string }, { items, authors }: HiddenVault) {
  return items.includes(_id) || (authorHash !== undefined && authors.includes(authorHash));
}
