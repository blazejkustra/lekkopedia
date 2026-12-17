import type { Episode, Topic } from "../../data/archive.ts";
import type { EpisodeRef, GameEpisode, LoreEntry, Quote, QuizQuote } from "../../data/types.ts";
import { formatDate, formatNumber, formatTimestamp } from "../../lib/format.ts";
import { pick, shuffled } from "../../lib/random.ts";
import { paths } from "../../lib/router.tsx";

export type Option = { key: string; label: string; correct: boolean; thumb?: { videoId: string; title: string } };

export type Question = {
  prompt: string;
  quote?: string;
  detail?: string;
  detailThumb?: { videoId: string; title: string };
  options: Option[];
  explanation: { text: string; href: string; label: string };
};

type Random = () => number;

const POPULAR_COUNT = 400;
const EASY_LORE_MIN_TIER = 3;
const VIEWS_RATIO = 3;
const GENERIC_TOPIC = /wst[eę]p|zako[nń]czenie|po[zż]egnanie|intro|powitanie|zapowied[zź]|reklama|podzi[eę]kowania|pozdrowienia/i;

export const ERAS = [
  { label: "2011–2012", from: 2011, to: 2012 },
  { label: "2013–2014", from: 2013, to: 2014 },
  { label: "2019–2021", from: 2019, to: 2021 },
  { label: "2022–2026", from: 2022, to: 2026 },
];

function yearOf(date: string | undefined) {
  return Number(date?.slice(0, 4));
}

function eraIndex(date: string | undefined) {
  const year = yearOf(date);
  return ERAS.findIndex((era) => year >= era.from && year <= era.to);
}

function thumbOf(episode: { videoId: string; title: string }) {
  return { videoId: episode.videoId, title: episode.title };
}

function episodeOption(episode: { videoId: string; title: string }, correct: boolean): Option {
  return { key: episode.videoId, label: episode.title, correct, thumb: thumbOf(episode) };
}

export function popularEpisodes(pool: GameEpisode[]) {
  return [...pool].sort((a, b) => b.viewCount - a.viewCount).slice(0, POPULAR_COUNT).filter((episode) => eraIndex(episode.date) !== -1);
}

function oneFromEachOtherEra(popular: GameEpisode[], excludedEra: number, count: number, random: Random) {
  const otherEras = shuffled(
    ERAS.map((_, index) => index).filter((index) => index !== excludedEra),
    random,
  );
  return otherEras
    .map((era) => popular.filter((episode) => eraIndex(episode.date) === era))
    .filter((candidates) => candidates.length > 0)
    .slice(0, count)
    .map((candidates) => pick(candidates, random));
}

export function easyLoreQuestion(lore: LoreEntry[], random: Random): Question | null {
  const known = lore.filter((entry) => entry.tier >= EASY_LORE_MIN_TIER && entry.description.length > 20);
  if (known.length < 4) {
    return null;
  }
  const [answer, ...others] = shuffled(known, random).slice(0, 4);
  const options = shuffled([answer, ...others], random).map((entry) => ({
    key: entry.slug,
    label: entry.description,
    correct: entry.slug === answer.slug,
  }));
  return {
    prompt: `Co to jest „${answer.name}”?`,
    options,
    explanation: {
      text: `Pierwszy raz w odcinku z ${formatDate(answer.first.episode.date)}.`,
      href: paths.episode(answer.first.episode.videoId, answer.first.startSeconds),
      label: answer.first.episode.title,
    },
  };
}

export function pickPopularQuote(quotes: Quote[], popular: GameEpisode[], random: Random) {
  const popularIds = new Set(popular.map((episode) => episode.videoId));
  const fromPopular = quotes.filter((quote) => popularIds.has(quote.episode.videoId) && eraIndex(quote.episode.date) !== -1);
  return fromPopular.length > 0 ? pick(fromPopular, random) : null;
}

export function easyQuoteQuestion(quote: Quote, popular: GameEpisode[], random: Random): Question | null {
  const distractors = oneFromEachOtherEra(popular, eraIndex(quote.episode.date), 3, random);
  if (distractors.length < 3) {
    return null;
  }
  const options = shuffled([episodeOption(quote.episode, true), ...distractors.map((episode) => episodeOption(episode, false))], random);
  return {
    prompt: "Z którego odcinka jest ten cytat?",
    quote: quote.text,
    options,
    explanation: {
      text: `Padło w ${formatTimestamp(quote.startSeconds)} odcinka z ${formatDate(quote.episode.date)}.`,
      href: paths.episode(quote.episode.videoId, quote.startSeconds),
      label: quote.episode.title,
    },
  };
}

export function easyEraQuestion(popular: GameEpisode[], random: Random): Question {
  const episode = pick(popular, random);
  const correct = eraIndex(episode.date);
  return {
    prompt: "Z której ery jest ten odcinek?",
    detail: episode.title,
    detailThumb: thumbOf(episode),
    options: ERAS.map((era, index) => ({ key: era.label, label: era.label, correct: index === correct })),
    explanation: { text: `Wyszedł ${formatDate(episode.date)}.`, href: paths.episode(episode.videoId), label: episode.title },
  };
}

export function pickViewsPair(popular: GameEpisode[], random: Random): [GameEpisode, GameEpisode] | null {
  const candidates = shuffled(popular, random);
  const first = candidates[0];
  const second = candidates.find((episode) => {
    const ratio = Math.max(episode.viewCount, first.viewCount) / Math.max(1, Math.min(episode.viewCount, first.viewCount));
    return ratio >= VIEWS_RATIO;
  });
  return first && second ? [first, second] : null;
}

export function easyViewsQuestion([first, second]: [GameEpisode, GameEpisode], random: Random): Question {
  const winner = first.viewCount > second.viewCount ? first : second;
  return {
    prompt: "Który odcinek ma więcej wyświetleń?",
    options: shuffled([first, second], random).map((episode) => episodeOption(episode, episode.videoId === winner.videoId)),
    explanation: {
      text: `„${first.title}”: około ${formatNumber(first.viewCount)}, „${second.title}”: około ${formatNumber(second.viewCount)}.`,
      href: paths.episode(winner.videoId),
      label: winner.title,
    },
  };
}

export function pickTopicPair(popular: GameEpisode[], random: Random): [GameEpisode, GameEpisode] {
  const host = pick(popular, random);
  const [foreign] = oneFromEachOtherEra(popular, eraIndex(host.date), 1, random);
  return [host, foreign ?? pick(popular, random)];
}

function specificTopics(topics: Topic[]) {
  return topics.filter((topic) => !GENERIC_TOPIC.test(topic.title));
}

export function easyTopicQuestion(host: { episode: Episode; topics: Topic[] }, foreign: { episode: Episode; topics: Topic[] }, random: Random): Question | null {
  const own = shuffled(specificTopics(host.topics), random).slice(0, 3);
  const intruder = pick(specificTopics(foreign.topics), random);
  if (own.length < 3 || !intruder) {
    return null;
  }
  const options = shuffled(
    [...own.map((topic) => ({ key: topic._id, label: topic.title, correct: false })), { key: intruder._id, label: intruder.title, correct: true }],
    random,
  );
  return {
    prompt: "Który temat NIE pojawił się w tym odcinku?",
    detail: host.episode.title,
    detailThumb: thumbOf(host.episode),
    options,
    explanation: {
      text: `„${intruder.title}” jest z odcinka z ${formatDate(foreign.episode.date)}.`,
      href: paths.episode(foreign.episode.videoId, intruder.startSeconds),
      label: foreign.episode.title,
    },
  };
}

function yearOptions(correctYear: number, random: Random) {
  const nearby = shuffled(
    [-3, -2, -1, 1, 2, 3].map((offset) => correctYear + offset).filter((year) => year >= 2011 && year <= 2026),
    random,
  );
  return shuffled([correctYear, ...nearby.slice(0, 3)], random);
}

function yearOptionList(correctYear: number, random: Random): Option[] {
  return yearOptions(correctYear, random).map((year) => ({ key: String(year), label: String(year), correct: year === correctYear }));
}

export function hardQuoteQuestion({ quote, options }: QuizQuote): Question {
  return {
    prompt: "Z którego odcinka jest ten cytat?",
    quote: quote.text,
    options: options.map((episode: EpisodeRef) => ({ key: episode.videoId, label: episode.title, correct: episode.videoId === quote.episode.videoId })),
    explanation: {
      text: `Padło w ${formatTimestamp(quote.startSeconds)} odcinka z ${formatDate(quote.episode.date)}.`,
      href: paths.episode(quote.episode.videoId, quote.startSeconds),
      label: quote.episode.title,
    },
  };
}

export function hardLoreQuestion(entry: LoreEntry, random: Random): Question {
  const year = yearOf(entry.first.episode.date);
  return {
    prompt: `W którym roku pierwszy raz pojawiło się „${entry.name}”?`,
    options: yearOptionList(year, random),
    explanation: {
      text: `Pierwszy raz ${formatDate(entry.first.episode.date)}.`,
      href: paths.episode(entry.first.episode.videoId, entry.first.startSeconds),
      label: entry.first.episode.title,
    },
  };
}

export function hardYearQuestion(pool: GameEpisode[], random: Random): Question {
  const episode = pick(pool, random);
  return {
    prompt: "W którym roku wyszedł ten odcinek?",
    detail: episode.title,
    options: yearOptionList(yearOf(episode.date), random),
    explanation: { text: `Wyszedł ${formatDate(episode.date)}.`, href: paths.episode(episode.videoId), label: episode.title },
  };
}
