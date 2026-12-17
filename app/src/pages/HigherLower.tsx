import { useEffect, useState } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { useGamePool } from "../data/content.ts";
import type { GameEpisode } from "../data/types.ts";
import { formatNumber } from "../lib/format.ts";
import { pick } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";
import { readStoredNumber, writeStored } from "../lib/storage.ts";

type Guess = "higher" | "lower";
type Phase = "guessing" | "right" | "wrong";

const BEST_KEY = "lekkopedia-wyzej-nizej-wyswietlenia";
const NEXT_ROUND_MS = 1400;

function viewsLabel(episode: GameEpisode) {
  return `około ${formatNumber(episode.viewCount)} wyświetleń`;
}

function isCorrect(left: GameEpisode, right: GameEpisode, guess: Guess) {
  const difference = right.viewCount - left.viewCount;
  return difference === 0 || (guess === "higher" ? difference > 0 : difference < 0);
}

function drawOther(pool: GameEpisode[], current: GameEpisode) {
  return pick(pool.filter((episode) => episode.videoId !== current.videoId));
}

function EpisodeSide({ episode, hidden }: { episode: GameEpisode; hidden: boolean }) {
  return (
    <div className="hl-side">
      <Thumb videoId={episode.videoId} title={episode.title} sizes="(max-width: 640px) 100vw, 480px" eager />
      <p className="hl-title">{episode.title}</p>
      <p className={hidden ? "hl-value hl-hidden" : "hl-value"}>{hidden ? "?" : viewsLabel(episode)}</p>
    </div>
  );
}

function Game({ pool }: { pool: GameEpisode[] }) {
  const [left, setLeft] = useState(() => pick(pool));
  const [right, setRight] = useState(() => drawOther(pool, left));
  const [phase, setPhase] = useState<Phase>("guessing");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readStoredNumber(BEST_KEY));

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
    if (!isCorrect(left, right, choice)) {
      setPhase("wrong");
      return;
    }
    const nextScore = score + 1;
    setScore(nextScore);
    setPhase("right");
    if (nextScore > best) {
      setBest(nextScore);
      writeStored(BEST_KEY, String(nextScore));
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
      <p className="game-meta">
        Wynik <strong>{score}</strong>, rekord <strong>{best}</strong>
      </p>
      <div className="hl-board">
        <EpisodeSide episode={left} hidden={false} />
        <div className="hl-middle">
          <p>
            Drugi odcinek <span className="hl-question">ma więcej czy mniej wyświetleń?</span>
          </p>
          {phase === "guessing" && (
            <div className="actions hl-buttons">
              <button type="button" className="button-primary" onClick={() => guess("higher")}>
                Więcej
              </button>
              <button type="button" className="button-primary" onClick={() => guess("lower")}>
                Mniej
              </button>
            </div>
          )}
          {phase === "right" && <p className="verdict-good">Zgadza się.</p>}
          {phase === "wrong" && (
            <div className="hl-wrong">
              <p className="verdict-bad">Chłopa nie ma. Koniec przy wyniku {score}.</p>
              <button type="button" className="button-primary" onClick={restart}>
                Jeszcze raz
              </button>
            </div>
          )}
        </div>
        <EpisodeSide episode={right} hidden={phase === "guessing"} />
      </div>
      {phase !== "guessing" && (
        <p className="hl-link">
          <Link href={paths.episode(right.videoId)}>Otwórz „{right.title}”</Link>
        </p>
      )}
    </div>
  );
}

export function HigherLower() {
  const pool = useGamePool();
  return (
    <div className="page">
      <h1>Wyżej czy niżej</h1>
      <p className="lead">Który odcinek obejrzało więcej osób? Zgaduj, aż się pomylisz. Wyświetlenia są zaokrąglone, tak jak pokazuje je YouTube.</p>
      {pool ? <Game pool={pool} /> : <p className="dim">wczytywanie…</p>}
    </div>
  );
}
