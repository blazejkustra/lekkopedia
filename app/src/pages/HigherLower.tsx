import { useEffect, useState } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { useGamePool } from "../data/planned.ts";
import type { GameEpisode } from "../data/types.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { pick } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";
import { readStoredNumber, writeStored } from "../lib/storage.ts";

type Mode = "views" | "age";
type Guess = "higher" | "lower";
type Phase = "guessing" | "right" | "wrong";

const BEST_KEY: Record<Mode, string> = { views: "lekkopedia-wyzej-nizej-wyswietlenia", age: "lekkopedia-wyzej-nizej-wiek" };
const NEXT_ROUND_MS = 1400;

const MODE_COPY: Record<Mode, { tab: string; question: string; higher: string; lower: string }> = {
  views: { tab: "Wyświetlenia", question: "ma więcej czy mniej wyświetleń?", higher: "Więcej", lower: "Mniej" },
  age: { tab: "Wiek", question: "jest nowszy czy starszy?", higher: "Nowszy", lower: "Starszy" },
};

function valueOf(episode: GameEpisode, mode: Mode) {
  return mode === "views" ? episode.viewCount : new Date(episode.date ?? 0).getTime();
}

function describe(episode: GameEpisode, mode: Mode) {
  return mode === "views" ? `około ${formatNumber(episode.viewCount)} wyświetleń` : formatDate(episode.date);
}

function isCorrect(left: GameEpisode, right: GameEpisode, guess: Guess, mode: Mode) {
  const difference = valueOf(right, mode) - valueOf(left, mode);
  return difference === 0 || (guess === "higher" ? difference > 0 : difference < 0);
}

function drawOther(pool: GameEpisode[], current: GameEpisode) {
  const candidates = pool.filter((episode) => episode.videoId !== current.videoId && episode.date !== current.date);
  return pick(candidates);
}

function EpisodeSide({ episode, value, hidden }: { episode: GameEpisode; value: string; hidden: boolean }) {
  return (
    <div className="hl-side">
      <Thumb videoId={episode.videoId} title={episode.title} sizes="(max-width: 640px) 100vw, 480px" eager />
      <p className="hl-title">{episode.title}</p>
      <p className={hidden ? "hl-value hl-hidden" : "hl-value"}>{hidden ? "?" : value}</p>
    </div>
  );
}

function Game({ pool, mode }: { pool: GameEpisode[]; mode: Mode }) {
  const [left, setLeft] = useState(() => pick(pool));
  const [right, setRight] = useState(() => drawOther(pool, left));
  const [phase, setPhase] = useState<Phase>("guessing");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readStoredNumber(BEST_KEY[mode]));
  const copy = MODE_COPY[mode];

  useEffect(() => {
    if (phase !== "right") {
      return;
    }
    const timer = window.setTimeout(() => {
      setLeft(right);
      setRight(drawOther(pool, right));
      setPhase("guessing");
    }, NEXT_ROUND_MS);
    return () => window.clearTimeout(timer);
  }, [phase, pool, right]);

  const guess = (choice: Guess) => {
    if (!isCorrect(left, right, choice, mode)) {
      setPhase("wrong");
      return;
    }
    const nextScore = score + 1;
    setScore(nextScore);
    setPhase("right");
    if (nextScore > best) {
      setBest(nextScore);
      writeStored(BEST_KEY[mode], String(nextScore));
    }
  };

  const restart = () => {
    const first = pick(pool);
    setLeft(first);
    setRight(drawOther(pool, first));
    setScore(0);
    setPhase("guessing");
  };

  return (
    <div className="hl-game">
      <p className="hl-score">
        Wynik <strong>{score}</strong> · rekord <strong>{best}</strong>
      </p>
      <div className="hl-board">
        <EpisodeSide episode={left} value={describe(left, mode)} hidden={false} />
        <div className="hl-middle">
          <p>
            Ten po prawej <span className="hl-question">{copy.question}</span>
          </p>
          {phase === "guessing" && (
            <div className="hl-buttons">
              <button type="button" className="button-primary" onClick={() => guess("higher")}>
                {copy.higher}
              </button>
              <button type="button" className="button-primary" onClick={() => guess("lower")}>
                {copy.lower}
              </button>
            </div>
          )}
          {phase === "right" && <p className="hl-verdict hl-right">Zgadza się.</p>}
          {phase === "wrong" && (
            <div className="hl-verdict hl-wrong">
              <p>Chłopa nie ma. Koniec przy wyniku {score}.</p>
              <button type="button" className="button-primary" onClick={restart}>
                Jeszcze raz
              </button>
            </div>
          )}
        </div>
        <EpisodeSide episode={right} value={describe(right, mode)} hidden={phase === "guessing"} />
      </div>
      {phase !== "guessing" && (
        <p className="dim hl-links">
          <Link href={paths.episode(right.videoId)}>Otwórz „{right.title}”</Link>
        </p>
      )}
    </div>
  );
}

export function HigherLower() {
  const pool = useGamePool();
  const [mode, setMode] = useState<Mode>("views");
  return (
    <div className="page">
      <h1>Wyżej czy niżej</h1>
      <p className="lead">Dwa odcinki, jedno pytanie. Wyświetlenia są zaokrąglone, tak jak pokazuje je YouTube.</p>
      <div className="segmented" role="tablist">
        {(Object.keys(MODE_COPY) as Mode[]).map((option) => (
          <button key={option} type="button" role="tab" aria-selected={mode === option} onClick={() => setMode(option)}>
            {MODE_COPY[option].tab}
          </button>
        ))}
      </div>
      {pool ? <Game key={mode} pool={pool} mode={mode} /> : <p className="dim">wczytywanie…</p>}
    </div>
  );
}
