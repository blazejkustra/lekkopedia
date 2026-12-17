import { useMemo, useState } from "react";
import { Sticker, type StickerName } from "../components/Sticker.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { useEpisode } from "../data/archive.ts";
import { useGamePool, useQuizQuote, useQuoteSample } from "../data/content.ts";
import { useLoreList } from "../data/lore.ts";
import { newSeed, pick, querySeed, seededRandom } from "../lib/random.ts";
import { Link } from "../lib/router.tsx";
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
  type Option,
  type Question,
} from "./quiz/questions.ts";

const QUESTION_COUNT = 10;
const QUOTE_SAMPLE = 50;

type Difficulty = "easy" | "hard";
type EasyKind = "lore" | "quote" | "era" | "topic" | "views";

const EASY_PLAN: EasyKind[] = ["lore", "quote", "era", "topic", "views", "lore", "quote", "era", "topic", "lore"];

const DIFFICULTY_COPY: Record<Difficulty, { tab: string; lead: string }> = {
  easy: { tab: "Łatwy", lead: "Dziesięć pytań o hasła, cytaty i odcinki, które zna każdy widz. Bez googlowania, chłop patrzy." },
  hard: { tab: "Trudny", lead: "Cytaty z dowolnych odcinków i dokładne lata. Dla tych, co oglądają od 2011 roku." },
};

function questionRandom(seed: number, index: number) {
  return seededRandom(seed * 31 + index + 7);
}

function useEasyQuestion(index: number, seed: number): Question | undefined {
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

function useHardQuestion(index: number, seed: number): Question | undefined {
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

const RATINGS: Array<{ min: number; title: string; text: string; sticker: StickerName }> = [
  { min: 9, title: "Pani Kasia osobiście", text: "Wiesz więcej niż prowadzący. Podejrzane.", sticker: "zachwyt" },
  { min: 7, title: "Grupa na Facebooku na dziś", text: "Stały widz. Grupa by cię przyjęła bez pytań.", sticker: "smiech-palec" },
  { min: 4, title: "Widz z łapką w górę", text: "Oglądasz, ale czasem przewijasz. Wiemy.", sticker: "mysli" },
  { min: 0, title: "Chłopa nie ma", text: "Wyłączyłeś przy pierwszym angielskim słowie, co?", sticker: "zalamany" },
];

function ratingFor(score: number) {
  return RATINGS.find((rating) => score >= rating.min) ?? RATINGS[RATINGS.length - 1];
}

type OptionState = { className: string; label: string } | null;

function optionState(option: Option, chosen: Option | null): OptionState {
  if (chosen && option.correct) {
    return { className: "is-correct", label: "Dobra odpowiedź" };
  }
  if (chosen && option === chosen) {
    return { className: "is-wrong", label: "Twoja odpowiedź" };
  }
  return null;
}

function OptionButton({ option, chosen, onChoose }: { option: Option; chosen: Option | null; onChoose: (option: Option) => void }) {
  const state = optionState(option, chosen);
  return (
    <li>
      <button
        type="button"
        className={state ? `quiz-option ${state.className}` : "quiz-option"}
        disabled={chosen !== null}
        onClick={() => onChoose(option)}
      >
        {option.thumb && <Thumb videoId={option.thumb.videoId} title={option.thumb.title} sizes="(max-width: 640px) 45vw, 240px" />}
        <span className="quiz-option-label">{option.label}</span>
        {state && <span className="quiz-option-state">{state.label}</span>}
      </button>
    </li>
  );
}

function QuestionCard({ question, onAnswer }: { question: Question; onAnswer: (correct: boolean) => void }) {
  const [chosen, setChosen] = useState<Option | null>(null);
  const withThumbs = question.options.some((option) => option.thumb);
  return (
    <div className="quiz-card">
      <h2>{question.prompt}</h2>
      {question.detailThumb && (
        <div className="quiz-detail-thumb">
          <Thumb videoId={question.detailThumb.videoId} title={question.detailThumb.title} sizes="(max-width: 640px) 100vw, 420px" eager />
        </div>
      )}
      {question.quote && (
        <p className="spoken quiz-quote">
          <span className="caption">{question.quote}</span>
        </p>
      )}
      {question.detail && <p className="quiz-detail">{question.detail}</p>}
      <ul className={withThumbs ? "quiz-options quiz-options-thumbs" : "quiz-options"}>
        {question.options.map((option) => (
          <OptionButton key={option.key} option={option} chosen={chosen} onChoose={setChosen} />
        ))}
      </ul>
      {chosen && (
        <div className="quiz-after">
          <p className={chosen.correct ? "verdict-good" : "verdict-bad"}>{chosen.correct ? "Dobrze." : "Pudło."}</p>
          <p>
            {question.explanation.text} <Link href={question.explanation.href}>Zobacz ten moment: {question.explanation.label}</Link>
          </p>
          <button type="button" className="button-primary" onClick={() => onAnswer(chosen.correct)}>
            Dalej
          </button>
        </div>
      )}
    </div>
  );
}

type QuestionProps = { index: number; seed: number; onAnswer: (correct: boolean) => void };

function LoadedQuestion({ question, index, seed, onAnswer }: QuestionProps & { question: Question | undefined }) {
  if (!question) {
    return <p className="dim">wczytywanie…</p>;
  }
  return <QuestionCard key={`${seed}-${index}`} question={question} onAnswer={onAnswer} />;
}

function EasyQuestion(props: QuestionProps) {
  return <LoadedQuestion {...props} question={useEasyQuestion(props.index, props.seed)} />;
}

function HardQuestion(props: QuestionProps) {
  return <LoadedQuestion {...props} question={useHardQuestion(props.index, props.seed)} />;
}

function Result({ score, onRestart }: { score: number; onRestart: () => void }) {
  const rating = ratingFor(score);
  return (
    <div className="quiz-result">
      <div>
        <p className="display">
          {score} / {QUESTION_COUNT}
        </p>
        <h2>{rating.title}</h2>
        <p>{rating.text}</p>
        <button type="button" className="button-primary" onClick={onRestart}>
          Jeszcze raz
        </button>
      </div>
      <Sticker name={rating.sticker} height={160} tilt={-5} eager />
    </div>
  );
}

function QuizRun({ difficulty }: { difficulty: Difficulty }) {
  const [seed, setSeed] = useState(newSeed);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const answer = (correct: boolean) => {
    setScore(score + (correct ? 1 : 0));
    setIndex(index + 1);
  };
  const restart = () => {
    setSeed(newSeed());
    setIndex(0);
    setScore(0);
  };
  if (index >= QUESTION_COUNT) {
    return <Result score={score} onRestart={restart} />;
  }
  const Question = difficulty === "easy" ? EasyQuestion : HardQuestion;
  return (
    <>
      <p className="game-meta">
        Pytanie {index + 1} z {QUESTION_COUNT}, wynik {score}
      </p>
      <Question index={index} seed={seed} onAnswer={answer} />
    </>
  );
}

export function Quiz() {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  return (
    <div className="page page-narrow">
      <h1>Jesteś prawdziwym fanem LS?</h1>
      <p className="lead">{DIFFICULTY_COPY[difficulty].lead}</p>
      <div className="tabs quiz-tabs" role="tablist" aria-label="Poziom trudności">
        {(Object.keys(DIFFICULTY_COPY) as Difficulty[]).map((option) => (
          <button key={option} type="button" role="tab" aria-selected={difficulty === option} onClick={() => setDifficulty(option)}>
            {DIFFICULTY_COPY[option].tab}
          </button>
        ))}
      </div>
      <QuizRun key={difficulty} difficulty={difficulty} />
    </div>
  );
}
