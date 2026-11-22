import { useEffect, useState } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { useLatestEpisodes } from "../data/archive.ts";
import { useLoreList, useNextEpisodeEstimate } from "../data/planned.ts";
import type { NextEpisodeEstimate } from "../data/types.ts";
import { formatAgo, formatDate, formatTimestamp, splitDuration } from "../lib/format.ts";
import { SEARCH_EXAMPLES, TIER_NAMES } from "../lib/lore.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

function useNow(intervalMs: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <span className="countdown-unit">
      <strong>{String(value).padStart(2, "0")}</strong>
      <span>{label}</span>
    </span>
  );
}

function Countdown({ target, now }: { target: number; now: number }) {
  if (target <= now) {
    return <p className="countdown-live">Powinien być już na kanale. Odśwież YouTube.</p>;
  }
  const { days, hours, minutes, seconds } = splitDuration(target - now);
  return (
    <p className="countdown" aria-label="Czas do następnego odcinka">
      {days > 0 && <CountdownUnit value={days} label="dni" />}
      <CountdownUnit value={hours} label="godz." />
      <CountdownUnit value={minutes} label="min" />
      <CountdownUnit value={seconds} label="s" />
    </p>
  );
}

const WEEKDAY_NAMES = ["niedzielę", "poniedziałek", "wtorek", "środę", "czwartek", "piątek", "sobotę"];

function nextLabel(estimate: NextEpisodeEstimate) {
  if (estimate.nextAt === null) {
    return "Nie wiemy, kiedy następny odcinek.";
  }
  const day = WEEKDAY_NAMES[new Date(estimate.nextAt).getDay()];
  const hedge = estimate.confidence === "high" ? "" : "pewnie ";
  return `Następny odcinek ${hedge}w ${day} o ${estimate.typicalTime}`;
}

function Hero() {
  const estimate = useNextEpisodeEstimate();
  const now = useNow(1000);
  if (!estimate) {
    return <section className="hero hero-loading" />;
  }
  const { latest } = estimate;
  return (
    <section className="hero">
      <div className="hero-next">
        <p className="hero-label">{nextLabel(estimate)}</p>
        {estimate.nextAt !== null && <Countdown target={estimate.nextAt} now={now} />}
      </div>
      <Link className="hero-latest" href={paths.episode(latest.videoId)}>
        <Thumb videoId={latest.videoId} title={latest.title} sizes="(max-width: 640px) 40vw, 200px" eager />
        <span>
          <span className="hero-latest-when">Ostatni odcinek {formatAgo(now - latest.publishedAt)}</span>
          <span className="hero-latest-title">{latest.title}</span>
        </span>
      </Link>
    </section>
  );
}

function LoreTeaser() {
  const lore = useLoreList("joke");
  if (!lore) {
    return null;
  }
  return (
    <section className="home-section">
      <div className="section-head">
        <h2>Lekkopedia</h2>
        <Link href={paths.lore()}>wszystkie hasła</Link>
      </div>
      <ol className="lore-teaser">
        {lore.slice(0, 6).map((entry) => (
          <li key={entry.slug}>
            <Link href={paths.loreEntry(entry.slug)}>
              <span className="lore-name">{entry.name}</span>
              <span className={`tier tier-${entry.tier}`}>{TIER_NAMES[entry.tier]}</span>
              <span className="dim">{entry.episodeCount} odc.</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LatestEpisodes() {
  const episodes = useLatestEpisodes(6);
  return (
    <section className="home-section">
      <div className="section-head">
        <h2>Najnowsze odcinki</h2>
      </div>
      <ul className="episode-rows">
        {(episodes ?? []).map((episode) => (
          <li key={episode._id}>
            <Link href={paths.episode(episode.videoId)}>
              <Thumb videoId={episode.videoId} title={episode.title} badge={formatTimestamp(episode.durationSeconds)} />
              <span>
                <span className="row-title">{episode.title}</span>
                <span className="row-meta">{formatDate(episode.date)}</span>
                {episode.summary && <span className="row-text clamp-2">{episode.summary}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PlayLinks() {
  return (
    <section className="home-section play-links">
      <Link className="play-link" href={paths.random()}>
        <strong>Losuj moment</strong>
        <span>Jedna przypadkowa minuta z 551 godzin.</span>
      </Link>
      <Link className="play-link" href={paths.quiz()}>
        <strong>Jesteś prawdziwym fanem LS?</strong>
        <span>Dziesięć pytań. Pani Kasia zdałaby za pierwszym razem.</span>
      </Link>
      <Link className="play-link" href={paths.higherLower()}>
        <strong>Wyżej czy niżej</strong>
        <span>Który odcinek ma więcej wyświetleń?</span>
      </Link>
    </section>
  );
}

export function Home() {
  const [term, setTerm] = useState("");
  const goToSearch = (value: string) => navigate(paths.search(value));
  useEffect(() => {
    if (term.trim().length >= 2) {
      navigate(paths.search(term), { replace: false });
    }
  }, [term]);
  return (
    <div className="page page-home">
      <Hero />
      <section className="home-search">
        <h1>Co pamiętasz z odcinka?</h1>
        <SearchBox value={term} onChange={setTerm} onSubmit={goToSearch} />
        <div className="chips">
          {SEARCH_EXAMPLES.map((example) => (
            <Link key={example} href={paths.search(example)}>
              {example}
            </Link>
          ))}
        </div>
      </section>
      <PlayLinks />
      <LoreTeaser />
      <LatestEpisodes />
    </div>
  );
}
