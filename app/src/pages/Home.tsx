import { useEffect, useState } from "react";
import { GameTeasers } from "../components/GameTeasers.tsx";
import { HomeFrame } from "../components/HomeFrame.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { useEpisode, useLatestEpisodes } from "../data/archive.ts";
import { useLoreFeatured } from "../data/lore.ts";
import { useNextEpisodeEstimate } from "../data/content.ts";
import type { NextEpisodeEstimate } from "../data/types.ts";
import { episodesLabel, formatAgo, formatDate, formatTimestamp, splitDuration } from "../lib/format.ts";
import { tierName } from "../lib/lore.ts";
import { useSearchChips } from "../data/searchChips.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

const LATEST_TOPICS = 6;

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

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

function CountdownPart({ value, unit }: { value: string; unit: string }) {
  return (
    <span className="countdown-part">
      <span className="countdown-value">{value}</span>
      <span className="countdown-unit">{unit}</span>
    </span>
  );
}

function Colon() {
  return (
    <span className="countdown-colon" aria-hidden="true">
      :
    </span>
  );
}

function Countdown({ target, now }: { target: number; now: number }) {
  const { days, hours, minutes, seconds } = splitDuration(target - now);
  return (
    <p className="countdown" role="timer" aria-label="Czas do następnego odcinka">
      {days > 0 && <CountdownPart value={String(days)} unit={days === 1 ? "dzień" : "dni"} />}
      <CountdownPart value={String(hours)} unit="godz" />
      <Colon />
      <CountdownPart value={twoDigits(minutes)} unit="min" />
      <Colon />
      <CountdownPart value={twoDigits(seconds)} unit="sek" />
    </p>
  );
}

function NextEpisode({ estimate, now }: { estimate: NextEpisodeEstimate; now: number }) {
  if (isOverdue(estimate, now)) {
    return (
      <section className="home-next" aria-labelledby="home-next-title">
        <h2 id="home-next-title" className="home-next-overdue">
          Kacper jeszcze nie kliknął.
        </h2>
        <p className="home-next-note">Miało być o {estimate.typicalTime}. Palec już nad przyciskiem, chyba.</p>
      </section>
    );
  }
  const slot = nextSlot(estimate, now);
  return (
    <section className="home-next" aria-labelledby="home-next-title">
      <h2 id="home-next-title" className="home-next-title">
        Kolejny odcinek za*
      </h2>
      {slot !== null && <Countdown target={slot} now={now} />}
      <p className="home-next-note">*jak Kacper kliknie „Opublikuj”. {scheduleLabel(estimate)}</p>
    </section>
  );
}

function LatestTopics({ videoId }: { videoId: string }) {
  const data = useEpisode(videoId);
  if (!data || data.topics.length === 0) {
    return null;
  }
  return (
    <ol className="rows home-latest-topics">
      {data.topics.slice(0, LATEST_TOPICS).map((topic) => (
        <li key={topic._id}>
          <Link className="timed-link" href={paths.episode(videoId, topic.startSeconds)}>
            <span className="time">{formatTimestamp(topic.startSeconds)}</span>
            <span className="row-text">{topic.title}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function LatestEpisode({ latest, now }: { latest: NextEpisodeEstimate["latest"]; now: number }) {
  return (
    <section className="home-latest" aria-labelledby="home-latest-title">
      <div className="home-latest-head">
        <h2 id="home-latest-title">Ostatni odcinek</h2>
        <span className="meta">{formatAgo(now - latest.publishedAt)}</span>
      </div>
      <Link className="home-latest-link" href={paths.episode(latest.videoId)}>
        {latest.title}
      </Link>
      <LatestTopics videoId={latest.videoId} />
    </section>
  );
}

function Schedule() {
  const estimate = useNextEpisodeEstimate();
  const now = useNow(1000);
  if (estimate === undefined) {
    return <div className="home-next home-next-loading" />;
  }
  if (estimate === null) {
    return null;
  }
  return (
    <>
      <NextEpisode estimate={estimate} now={now} />
      <LatestEpisode latest={estimate.latest} now={now} />
    </>
  );
}

function HomeSearch() {
  const [term, setTerm] = useState("");
  const chips = useSearchChips();
  const goToSearch = (value: string) => navigate(paths.search(value));
  useEffect(() => {
    if (term.trim().length >= 2) {
      navigate(paths.search(term), { replace: false });
    }
  }, [term]);
  return (
    <section className="home-search" aria-labelledby="home-question">
      <h1 id="home-question" className="display">
        Co pamiętasz z odcinka?
      </h1>
      <SearchBox value={term} onChange={setTerm} onSubmit={goToSearch} />
      <div className="chips">
        {chips.map((example) => (
          <Link key={example} className="chip" href={paths.search(example)}>
            {example}
          </Link>
        ))}
      </div>
    </section>
  );
}

function LoreTeaser() {
  const lore = useLoreFeatured(6);
  if (!lore) {
    return null;
  }
  return (
    <section className="home-lore" aria-labelledby="home-lore-title">
      <div className="section-head">
        <h2 id="home-lore-title">Lekkopedia</h2>
        <Link href={paths.lore()}>wszystkie hasła</Link>
      </div>
      <ol className="rows lore-teaser">
        {lore.map((entry) => (
          <li key={entry.slug}>
            <Link className="row-link" href={paths.loreEntry(entry.slug)}>
              <span className="lore-teaser-name">
                <span className="row-title">{entry.name}</span>
                <span className={`tier tier-${entry.tier}`}>{tierName(entry.tier)}</span>
              </span>
              <span className="row-meta">
                {episodesLabel(entry.episodeCount)}, ostatnio {formatDate(entry.lastSeen.episode.date)}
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
    <section className="home-episodes" aria-labelledby="home-episodes-title">
      <div className="section-head">
        <h2 id="home-episodes-title">Najnowsze odcinki</h2>
      </div>
      <ul className="episode-rows">
        {(episodes ?? []).map((episode) => (
          <li key={episode._id}>
            <Link href={paths.episode(episode.videoId)}>
              <Thumb videoId={episode.videoId} title={episode.title} badge={formatTimestamp(episode.durationSeconds)} sizes="(max-width: 720px) 128px, 192px" />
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

export function Home() {
  return (
    <div className="page page-home">
      <div className="home-band home-top">
        <div className="home-main">
          <HomeFrame />
          <HomeSearch />
        </div>
        <div className="home-side">
          <Schedule />
        </div>
      </div>
      <div className="home-band home-lower">
        <div className="home-main">
          <LatestEpisodes />
        </div>
        <div className="home-side">
          <GameTeasers />
          <LoreTeaser />
        </div>
      </div>
    </div>
  );
}
