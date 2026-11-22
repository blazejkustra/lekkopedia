import { useState } from "react";
import chipsSource from "./search-chips.json?raw";
import { pick } from "../lib/random.ts";
import { isRecent, recentCutoff, RECENT_SHARE } from "../lib/recency.ts";

type ChipKind = "lore" | "topic" | "person" | "quote";
type Chip = { text: string; kind: ChipKind; date: string };

const CHIPS: Chip[] = JSON.parse(chipsSource);
const KIND_ORDER: ChipKind[] = ["lore", "quote", "person", "lore", "topic"];

function pickChip(kind: ChipKind, taken: Set<string>, cutoff: string) {
  const available = CHIPS.filter((chip) => chip.kind === kind && !taken.has(chip.text));
  const recent = available.filter((chip) => isRecent(chip.date, cutoff));
  const older = available.filter((chip) => !isRecent(chip.date, cutoff));
  const preferRecent = Math.random() < RECENT_SHARE;
  const pool = (preferRecent && recent.length > 0) || older.length === 0 ? recent : older;
  return pool.length > 0 ? pick(pool) : null;
}

function drawChips() {
  const cutoff = recentCutoff();
  const taken = new Set<string>();
  const chips: string[] = [];
  for (const kind of KIND_ORDER) {
    const chip = pickChip(kind, taken, cutoff);
    if (chip) {
      taken.add(chip.text);
      chips.push(chip.text);
    }
  }
  return chips;
}

export function useSearchChips() {
  const [chips] = useState(drawChips);
  return chips;
}
