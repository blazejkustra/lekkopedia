import { useMemo } from "react";
import { useEpisode } from "@/data/archive";
import { useGamePool, useQuizQuote, useQuoteSample } from "@/data/content";
import { useLoreList } from "@/data/lore";
import { pick, querySeed, seededRandom } from "@/lib/random";
import {
  easyEraQuestion,
  easyLoreQuestion,
  easyQuoteQuestion,
  easyTopicQuestion,
  easyViewsQuestion,
  hardLoreQuestion,
  hardQuoteQuestion,
  hardYearQuestion,
  pickPopularQuote,
  pickTopicPair,
  pickViewsPair,
  popularEpisodes,
  type Question,
} from "./QuizQuestions";

export const QUESTION_COUNT = 10;
const QUOTE_SAMPLE = 50;

export type Difficulty = "easy" | "hard";
type EasyKind = "lore" | "quote" | "era" | "topic" | "views";

const EASY_PLAN: EasyKind[] = ["lore", "quote", "era", "topic", "views", "lore", "quote", "era", "topic", "lore"];

function questionRandom(seed: number, index: number) {
  return seededRandom(seed * 31 + index + 7);
}

export function useEasyQuestion(index: number, seed: number): Question | undefined {
  const kind = EASY_PLAN[index % EASY_PLAN.length];
  const pool = useGamePool();
  const lore = useLoreList("joke");
  const quotes = useQuoteSample(QUOTE_SAMPLE, querySeed(seed, index));
  const popular = useMemo(() => (pool ? popularEpisodes(pool) : undefined), [pool]);
  const topicPair = useMemo(
    () => (popular && kind === "topic" ? pickTopicPair(popular, seededRandom(seed * 17 + index)) : null),
    [popular, kind, seed, index],
  );
  const host = useEpisode(topicPair?.[0].videoId ?? null);
  const foreign = useEpisode(topicPair?.[1].videoId ?? null);
  return useMemo(() => {
    if (!popular || !lore) {
      return undefined;
    }
    const random = questionRandom(seed, index);
    const fallback = () => easyEraQuestion(popular, random);
    if (kind === "lore") {
      return easyLoreQuestion(lore, random) ?? fallback();
    }
    if (kind === "quote") {
      if (!quotes) {
        return undefined;
      }
      const quote = pickPopularQuote(quotes, popular, random);
      return (quote && easyQuoteQuestion(quote, popular, random)) ?? fallback();
    }
    if (kind === "views") {
      const pair = pickViewsPair(popular, random);
      return pair ? easyViewsQuestion(pair, random) : fallback();
    }
    if (kind === "topic") {
      if (host === undefined || foreign === undefined) {
        return undefined;
      }
      return (host && foreign && easyTopicQuestion(host, foreign, random)) ?? fallback();
    }
    return fallback();
  }, [kind, popular, lore, quotes, host, foreign, seed, index]);
}

export function useHardQuestion(index: number, seed: number): Question | undefined {
  const quiz = useQuizQuote(querySeed(seed, index));
  const pool = useGamePool();
  const lore = useLoreList("joke");
  return useMemo(() => {
    if (!quiz || !pool || !lore) {
      return undefined;
    }
    const random = questionRandom(seed, index);
    if (index % 3 === 0) {
      return hardQuoteQuestion(quiz);
    }
    if (index % 3 === 1) {
      return hardLoreQuestion(pick(lore, random), random);
    }
    return hardYearQuestion(pool, random);
  }, [quiz, pool, lore, seed, index]);
}
