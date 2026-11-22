import { useMemo, useState } from "react";
import { useLoreList } from "../data/lore.ts";
import { useGamePool, useQuizQuote } from "../data/content.ts";
import type { EpisodeRef, GameEpisode, LoreEntry, QuizQuote } from "../data/types.ts";
import { formatDate } from "../lib/format.ts";
import { newSeed, pick, querySeed, seededRandom, shuffled } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";

const QUESTION_COUNT = 10;

type Option = { key: string; label: string; correct: boolean };
type Question = { prompt: string; detail?: string; options: Option[]; source: { href: string; label: string } };

function quoteQuestion({ quote, options }: QuizQuote): Question {
  return {
    prompt: "Z którego odcinka jest ten cytat?",
    detail: `„${quote.text}”`,
    options: options.map((episode: EpisodeRef) => ({ key: episode.videoId, label: episode.title, correct: episode.videoId === quote.episode.videoId })),
    source: { href: paths.episode(quote.episode.videoId, quote.startSeconds), label: quote.episode.title },
  };
}

function yearOptions(correctYear: number, random: () => number) {
  const nearby = shuffled([-3, -2, -1, 1, 2, 3].map((offset) => correctYear + offset).filter((year) => year >= 2011 && year <= 2026), random);
  return shuffled([correctYear, ...nearby.slice(0, 3)], random);
}

function loreQuestion(entry: LoreEntry, random: () => number): Question {
  const year = Number(entry.first.episode.date?.slice(0, 4));
  return {
    prompt: `W którym roku pierwszy raz pojawiło się „${entry.name}”?`,
    options: yearOptions(year, random).map((option) => ({ key: String(option), label: String(option), correct: option === year })),
    source: { href: paths.loreEntry(entry.slug), label: `${entry.name} w Lekkopedii` },
  };
}

function ageQuestion(pool: GameEpisode[], random: () => number): Question {
  const episode = pick(pool, random);
  const year = Number(episode.date?.slice(0, 4));
  return {
    prompt: "Kiedy wyszedł ten odcinek?",
    detail: episode.title,
    options: yearOptions(year, random).map((option) => ({ key: String(option), label: String(option), correct: option === year })),
    source: { href: paths.episode(episode.videoId), label: `${episode.title}, ${formatDate(episode.date)}` },
  };
}

function useQuestion(index: number, seed: number) {
  const quiz = useQuizQuote(querySeed(seed, index));
  const pool = useGamePool();
  const lore = useLoreList("joke");
  return useMemo(() => {
    if (!quiz || !pool || !lore) {
      return undefined;
    }
    const random = seededRandom(seed * 31 + index);
    if (index % 3 === 0) {
      return quoteQuestion(quiz);
    }
    if (index % 3 === 1) {
      return loreQuestion(pick(lore, random), random);
    }
    return ageQuestion(pool, random);
  }, [quiz, pool, lore, seed, index]);
}

const RATINGS = [
  { min: 9, title: "Pani Kasia osobiście", text: "Wiesz więcej niż prowadzący. Podejrzane." },
  { min: 7, title: "Grupa na Facebooku na dziś", text: "Stały widz. Grupa by cię przyjęła bez pytań." },
  { min: 4, title: "Widz z łapką w górę", text: "Oglądasz, ale czasem przewijasz. Wiemy." },
  { min: 0, title: "Chłopa nie ma", text: "Wyłączyłeś przy pierwszym angielskim słowie, co?" },
];

function ratingFor(score: number) {
  return RATINGS.find((rating) => score >= rating.min) ?? RATINGS[RATINGS.length - 1];
}

function QuestionCard({ question, onAnswer }: { question: Question; onAnswer: (correct: boolean) => void }) {
  const [chosen, setChosen] = useState<Option | null>(null);
  return (
    <div className="quiz-card">
      <h2>{question.prompt}</h2>
      {question.detail && <p className="quiz-detail">{question.detail}</p>}
      <ul className="quiz-options">
        {question.options.map((option) => {
          const state = chosen ? (option.correct ? "is-correct" : option === chosen ? "is-wrong" : "") : "";
          return (
            <li key={option.key}>
              <button type="button" className={state} disabled={chosen !== null} onClick={() => setChosen(option)}>
                {option.label}
              </button>
            </li>
          );
        })}
      </ul>
      {chosen && (
        <div className="quiz-after">
          <p>
            {chosen.correct ? "Dobrze." : "Pudło."} Źródło: <Link href={question.source.href}>{question.source.label}</Link>
          </p>
          <button type="button" className="button-primary" onClick={() => onAnswer(chosen.correct)}>
            Dalej
          </button>
        </div>
      )}
    </div>
  );
}

function Result({ score, onRestart }: { score: number; onRestart: () => void }) {
  const rating = ratingFor(score);
  return (
    <div className="quiz-result">
      <p className="quiz-score">
        {score} / {QUESTION_COUNT}
      </p>
      <h2>{rating.title}</h2>
      <p>{rating.text}</p>
      <button type="button" className="button-primary" onClick={onRestart}>
        Jeszcze raz
      </button>
    </div>
  );
}

export function Quiz() {
  const [seed, setSeed] = useState(newSeed);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const question = useQuestion(index, seed);
  const answer = (correct: boolean) => {
    setScore(score + (correct ? 1 : 0));
    setIndex(index + 1);
  };
  const restart = () => {
    setSeed(newSeed());
    setIndex(0);
    setScore(0);
  };
  const finished = index >= QUESTION_COUNT;
  return (
    <div className="page page-narrow">
      <h1>Jesteś prawdziwym fanem LS?</h1>
      <p className="lead">Dziesięć pytań z cytatów, Lekkopedii i dat odcinków. Bez googlowania, chłop patrzy.</p>
      {!finished && (
        <p className="quiz-progress">
          Pytanie {index + 1} z {QUESTION_COUNT} · wynik {score}
        </p>
      )}
      {finished && <Result score={score} onRestart={restart} />}
      {!finished && question && <QuestionCard key={`${seed}-${index}`} question={question} onAnswer={answer} />}
      {!finished && !question && <p className="dim">wczytywanie…</p>}
    </div>
  );
}
