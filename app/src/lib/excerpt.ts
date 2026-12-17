const EXCERPT_BEFORE = 90;
const EXCERPT_LENGTH = 260;

export function foldForSearch(text: string) {
  return text.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

export function excerptAround(text: string, term: string) {
  if (text.length <= EXCERPT_LENGTH) {
    return text;
  }
  const folded = foldForSearch(text);
  const phraseAt = folded.indexOf(foldForSearch(term.trim()));
  const wordAt = folded.indexOf(foldForSearch(term.trim().split(/\s+/)[0] ?? ""));
  const position = phraseAt >= 0 ? phraseAt : wordAt;
  const start = Math.max(0, position - EXCERPT_BEFORE);
  const end = Math.min(text.length, start + EXCERPT_LENGTH);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}
