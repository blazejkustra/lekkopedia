import { useMemo, useState } from "react";
import { useGamePool, usePhrasesTop } from "../data/content.ts";
import type { GameEpisode, PhraseStat } from "../data/types.ts";
import { countLabel, formatNumber } from "../lib/format.ts";
import { newSeed, seededRandom, shuffled } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";
import { Sticker } from "./Sticker.tsx";
import { Thumb } from "./Thumb.tsx";

const POPULAR_COUNT = 300;
const VIEWS_RATIO = 2;

function popular(pool: GameEpisode[]) {
  return [...pool].sort((a, b) => b.viewCount - a.viewCount).slice(0, POPULAR_COUNT);
}

function viewsLabel(count: number) {
  if (count >= 1_000_000) {
    return `około ${formatNumber(Math.round(count / 100_000) / 10)} mln`;
  }
  return `około ${formatNumber(Math.round(count / 1000))} tys.`;
}

function isClearlyDifferent(a: GameEpisode, b: GameEpisode) {
  return Math.max(a.viewCount, b.viewCount) >= VIEWS_RATIO * Math.min(a.viewCount, b.viewCount);
}

function pickPair(candidates: GameEpisode[]) {
  const [first, ...rest] = candidates;
  const second = rest.find((episode) => isClearlyDifferent(first, episode)) ?? rest[0];
  return first && second ? [first, second] : null;
}

function useTeaserEpisodes() {
  const pool = useGamePool();
  const [seed] = useState(newSeed);
  return useMemo(() => {
    if (!pool) {
      return null;
    }
    const candidates = shuffled(popular(pool), seededRandom(seed));
    return { stack: candidates.slice(0, 3), pair: pickPair(candidates.slice(3)) };
  }, [pool, seed]);
}

function RandomTeaser({ stack }: { stack: GameEpisode[] }) {
  return (
    <Link className="teaser teaser-random" href={paths.random()}>
      <div className="teaser-text">
        <h3>Losuj moment</h3>
        <p>Jedna przypadkowa minuta z archiwum. Kręć, aż trafi się perełka.</p>
        <span className="teaser-cta">Kręć</span>
      </div>
      <div className="shuffle-stack" aria-hidden="true">
        {stack.map((episode) => (
          <Thumb key={episode.videoId} videoId={episode.videoId} title={episode.title} sizes="220px" className="shuffle-card" />
        ))}
        <Sticker name="zachwyt" height={120} tilt={8} className="sticker-peek sticker-random" />
      </div>
    </Link>
  );
}

function HigherLowerTeaser({ pair }: { pair: GameEpisode[] }) {
  const [known, hidden] = pair;
  return (
    <Link className="teaser teaser-versus" href={paths.higherLower()}>
      <div className="teaser-text">
        <h3>Wyżej czy niżej</h3>
        <p>Który odcinek obejrzało więcej osób?</p>
      </div>
      <div className="versus" aria-hidden="true">
        <figure>
          <Thumb videoId={known.videoId} title={known.title} sizes="180px" />
          <figcaption>{viewsLabel(known.viewCount)}</figcaption>
        </figure>
        <span className="versus-badge">vs</span>
        <figure>
          <Thumb videoId={hidden.videoId} title={hidden.title} sizes="180px" badge={<span className="versus-hidden">?</span>} />
          <figcaption>? wyświetleń</figcaption>
        </figure>
      </div>
      <span className="teaser-cta">Zgaduj</span>
    </Link>
  );
}

function QuizTeaser() {
  return (
    <Link className="teaser teaser-quiz" href={paths.quiz()}>
      <Sticker name="podejrzliwy" height={170} tilt={-6} className="sticker-quiz" />
      <div className="teaser-text">
        <h3>Jesteś prawdziwym fanem LS?</h3>
        <p className="teaser-aside">Pani Kasia zdałaby za pierwszym razem.</p>
        <p>Dziesięć pytań, łatwych albo trudnych.</p>
        <span className="teaser-cta">Sprawdź się</span>
      </div>
    </Link>
  );
}

function CounterTeaser({ phrase }: { phrase: PhraseStat }) {
  const max = Math.max(1, ...phrase.byYear.map((item) => item.count));
  return (
    <Link className="teaser teaser-counter" href={paths.counter(phrase.phrase)}>
      <div className="teaser-text">
        <h3>Ile razy padło</h3>
        <p>
          „{phrase.phrase}” padło <strong className="counter-big">{countLabel(phrase.count, "raz", "razy", "razy")}</strong>
        </p>
        <span className="teaser-cta">Policz swoją frazę</span>
      </div>
      <div className="counter-bars" aria-hidden="true">
        {phrase.byYear.map((item) => (
          <span key={item.year} style={{ height: `${(item.count / max) * 100}%` }} />
        ))}
      </div>
      <Sticker name="przewraca-oczami" height={110} tilt={10} className="sticker-peek sticker-counter" />
    </Link>
  );
}

export function GameTeasers() {
  const episodes = useTeaserEpisodes();
  const phrases = usePhrasesTop();
  const topPhrase = phrases ? [...phrases].sort((a, b) => b.count - a.count)[0] : undefined;
  return (
    <section className="home-section">
      <div className="section-head">
        <h2>Zagraj</h2>
      </div>
      <div className="teaser-row teaser-row-a">
        {episodes ? <RandomTeaser stack={episodes.stack} /> : <div className="teaser teaser-placeholder" />}
        {episodes?.pair ? <HigherLowerTeaser pair={episodes.pair} /> : <div className="teaser teaser-placeholder" />}
      </div>
      <div className="teaser-row teaser-row-b">
        <QuizTeaser />
        {topPhrase ? <CounterTeaser phrase={topPhrase} /> : <div className="teaser teaser-placeholder" />}
      </div>
    </section>
  );
}
