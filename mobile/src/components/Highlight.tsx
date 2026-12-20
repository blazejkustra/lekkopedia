import type { ReactNode } from "react";
import { Caption } from "./Caption";

const FALLBACK_MIN_LENGTH = 3;
const WORD = /[\p{L}\p{N}]+/gu;

type Range = { start: number; end: number };
type Token = Range & { word: string };

function foldChar(char: string) {
  const lower = char.toLowerCase();
  if (lower === "ł") {
    return "l";
  }
  return lower.normalize("NFD")[0] ?? lower;
}

function foldText(text: string) {
  return text.split("").map(foldChar).join("");
}

function tokenize(text: string): Token[] {
  return [...foldText(text).matchAll(WORD)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    word: match[0],
  }));
}

function phraseAt(tokens: Token[], termWords: string[], index: number) {
  return termWords.every((word, offset) => tokens[index + offset]?.word === word);
}

function phraseRanges(tokens: Token[], termWords: string[]) {
  const ranges: Range[] = [];
  tokens.forEach((token, index) => {
    const previous = ranges[ranges.length - 1];
    if ((!previous || token.start >= previous.end) && phraseAt(tokens, termWords, index)) {
      ranges.push({ start: token.start, end: tokens[index + termWords.length - 1].end });
    }
  });
  return ranges;
}

function wordRanges(tokens: Token[], termWords: string[]) {
  const whole = new Set(termWords.filter((word) => word.length >= FALLBACK_MIN_LENGTH));
  const last = termWords[termWords.length - 1];
  const prefix = last.length >= FALLBACK_MIN_LENGTH ? last : null;
  return tokens.filter((token) => whole.has(token.word) || (prefix !== null && token.word.startsWith(prefix)));
}

function matchRanges(text: string, term: string): Range[] {
  const termWords = tokenize(term).map((token) => token.word);
  if (termWords.length === 0) {
    return [];
  }
  const tokens = tokenize(text);
  const phrases = phraseRanges(tokens, termWords);
  return phrases.length > 0 ? phrases : wordRanges(tokens, termWords);
}

function splitByRanges(text: string, ranges: Range[]) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  ranges.forEach((range, index) => {
    parts.push(text.slice(cursor, range.start));
    parts.push(
      <Caption key={index} tone="yellow">
        {text.slice(range.start, range.end)}
      </Caption>,
    );
    cursor = range.end;
  });
  parts.push(text.slice(cursor));
  return parts;
}

function withoutOverlaps(ranges: Range[]) {
  const kept: Range[] = [];
  for (const range of ranges) {
    const last = kept[kept.length - 1];
    if (!last || range.start >= last.end) {
      kept.push(range);
    }
  }
  return kept;
}

function exactRanges(text: string, phrases: string[]) {
  const tokens = tokenize(text);
  const ranges = phrases
    .map((phrase) => tokenize(phrase).map((token) => token.word))
    .filter((words) => words.length > 0)
    .flatMap((words) => phraseRanges(tokens, words))
    .sort((a, b) => a.start - b.start);
  return withoutOverlaps(ranges);
}

export function Highlight({ text, term }: { text: string; term: string }) {
  return <>{splitByRanges(text, matchRanges(text, term))}</>;
}

export function PhraseHighlight({ text, phrases }: { text: string; phrases: string[] }) {
  return <>{splitByRanges(text, exactRanges(text, phrases))}</>;
}
