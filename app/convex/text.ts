const TOKEN_ALIASES: Record<string, string> = {
  kilo: "kg",
  kil: "kg",
  kilogram: "kg",
  kilograma: "kg",
  kilogramy: "kg",
  kilogramow: "kg",
  jeden: "1",
  dwa: "2",
  trzy: "3",
  cztery: "4",
  szesc: "6",
  siedem: "7",
  osiem: "8",
  dziewiec: "9",
  dziesiec: "10",
};

export function foldText(text: string) {
  return text.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function normalizeToken(word: string) {
  return TOKEN_ALIASES[word] ?? word;
}

export function toWords(text: string) {
  return foldText(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(normalizeToken);
}
