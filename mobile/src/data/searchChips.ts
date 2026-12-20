import { useState } from "react";
import { pick } from "@/lib/random";
import { isRecent, recentCutoff, RECENT_SHARE } from "@/lib/recency";
import chips from "./search-chips.json";

type ChipKind = "lore" | "topic" | "person" | "quote";
type Chip = { text: string; kind: ChipKind; date: string };

const CHIPS = chips as Chip[];
const KIND_ORDER: ChipKind[] = ["lore", "quote", "person", "lore", "topic"];

function pickChip(kind: ChipKind, taken: Set<string>, cutoff: string) {
  const available = CHIPS.filter((chip) => chip.kind === kind && !taken.has(chip.text));
  const recent = available.filter((chip) => isRecent(chip.date, cutoff));
  const older = available.filter((chip) => !isRecent(chip.date, cutoff));
  const preferRecent = Math.random() < RECENT_SHARE;
  const pool = (preferRecent && recent.length > 0) || older.length === 0 ? recent : older;
  return pool.length > 0 ? pick(pool) : null;
}

export function drawChips() {
  const cutoff = recentCutoff();
  const taken = new Set<string>();
  const drawn: string[] = [];
  for (const kind of KIND_ORDER) {
    const chip = pickChip(kind, taken, cutoff);
    if (chip) {
      taken.add(chip.text);
      drawn.push(chip.text);
    }
  }
  return drawn;
}

export function useSearchChips() {
  const [drawn, setDrawn] = useState(drawChips);
  return { chips: drawn, redraw: () => setDrawn(drawChips()) };
}
