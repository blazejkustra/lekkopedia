import { useEffect, useState } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { useLatestEpisodes } from "../data/archive.ts";
import { useLoreFeatured } from "../data/lore.ts";
import { useNextEpisodeEstimate } from "../data/content.ts";
import type { NextEpisodeEstimate } from "../data/types.ts";
import { formatAgo, formatDate, formatTimestamp, splitDuration } from "../lib/format.ts";
import { tierName } from "../lib/lore.ts";
import { useSearchChips } from "../data/searchChips.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

function useNow(intervalMs: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

const SHORT_WEEKDAYS = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];

function scheduleLabel(estimate: NextEpisodeEstimate) {
  const days = [...estimate.weekdays].sort((a, b) => a - b);
  const isWorkweek = days.join(",") === "1,2,3,4,5";
  const daysLabel = isWorkweek ? "pn–pt" : days.map((day) => SHORT_WEEKDAYS[day]).join(", ");
  return `Zwykle ${daysLabel}, ${estimate.typicalTime}.`;
}

const DAY_MS = 86_400_000;
const LATE_WINDOW_MS = 6 * 3_600_000;

function nextSlot(estimate: NextEpisodeEstimate, now: number) {
  if (estimate.nextAt === null || now <= estimate.nextAt + LATE_WINDOW_MS) {
    return estimate.nextAt;
  }
  let slot = estimate.nextAt;
  while (slot <= now || !estimate.weekdays.includes(new Date(slot).getDay())) {
    slot += DAY_MS;
  }
  return slot;
}

function isOverdue(estimate: NextEpisodeEstimate, now: number) {
  const slot = nextSlot(estimate, now);
  return slot !== null && slot <= now && estimate.latest.publishedAt < slot;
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
  const { days, hours, minutes, seconds } = splitDuration(target - now);
  return (
    <p className="countdown" role="timer" aria-label="Czas do następnego odcinka">
      {days > 0 && <CountdownUnit value={days} label="dni" />}
      <CountdownUnit value={hours} label="godz" />
      <CountdownUnit value={minutes} label="min" />
      <CountdownUnit value={seconds} label="sek" />
    </p>
  );
}

function NextEpisode({ estimate, now }: { estimate: NextEpisodeEstimate; now: number }) {
  if (isOverdue(estimate, now)) {
    return (
      <div className="hero-next">
        <p className="hero-headline">Karol jeszcze nie kliknął.</p>
        <p className="hero-schedule">Miało być o {estimate.typicalTime}. Palec już nad przyciskiem, chyba.</p>
      </div>
    );
  }
  return (
    <div className="hero-next">
      <p className="hero-headline">Kolejny odcinek za<span className="hero-star">*</span></p>
      {nextSlot(estimate, now) !== null && <Countdown target={nextSlot(estimate, now) ?? now} now={now} />}
      <p className="hero-schedule"><span className="hero-star">*</span>jak Karol kliknie „Opublikuj”. {scheduleLabel(estimate)}</p>
    </div>
  );
}

function Hero() {
  const estimate = useNextEpisodeEstimate();
  const now = useNow(1000);
  if (estimate === undefined) {
    return <section className="hero hero-loading" />;
  }
  if (estimate === null) {
    return null;
  }
  const { latest } = estimate;
  return (
    <section className="hero">
      <NextEpisode estimate={estimate} now={now} />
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
  const lore = useLoreFeatured(6);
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
        {lore.map((entry) => (
          <li key={entry.slug}>
            <Link href={paths.loreEntry(entry.slug)}>
              <span className="lore-name">{entry.name}</span>
              <span className={`tier tier-${entry.tier}`}>{tierName(entry.tier)}</span>
              <span className="dim">
                {entry.episodeCount} odc. · ostatnio {formatDate(entry.lastSeen.episode.date)}
              </span>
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
  const chips = useSearchChips();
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
          {chips.map((example) => (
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
