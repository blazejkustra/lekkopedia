import { useMemo } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { useGamePool, useTimeline } from "../data/content.ts";
import type { GameEpisode, TimelineEvent } from "../data/types.ts";
import { episodesLabel, formatDate } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";

function countByYear(episodes: GameEpisode[]) {
  const counts = new Map<number, number>();
  for (const episode of episodes) {
    const year = Number(episode.date?.slice(0, 4));
    if (year) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => a[0] - b[0]);
}

function YearChart({ episodes }: { episodes: GameEpisode[] }) {
  const years = useMemo(() => countByYear(episodes), [episodes]);
  const max = Math.max(1, ...years.map(([, count]) => count));
  return (
    <div className="year-chart" aria-label="Odcinki w kolejnych latach">
      {years.map(([year, count]) => (
        <span key={year} className="year-column" title={`${year}: ${episodesLabel(count)}`}>
          <small>{count}</small>
          <span style={{ height: `${(count / max) * 100}%` }} />
          <strong>{String(year).slice(2)}</strong>
        </span>
      ))}
    </div>
  );
}

function eventDate(event: TimelineEvent) {
  return event.endDate ? `${formatDate(event.date)} do ${formatDate(event.endDate)}` : formatDate(event.date);
}

type Moment = NonNullable<TimelineEvent["moments"]>[number];

function eventMoments(event: TimelineEvent): Moment[] {
  if (event.moments && event.moments.length > 0) {
    return event.moments;
  }
  return event.episode ? [{ episode: event.episode, startSeconds: null }] : [];
}

function MomentLinks({ moments }: { moments: Moment[] }) {
  return (
    <ul className="event-more">
      {moments.map((moment) => (
        <li key={`${moment.episode.videoId}-${moment.startSeconds}`}>
          <Link href={paths.episode(moment.episode.videoId, moment.startSeconds)}>{moment.episode.title}</Link>
          <span className="dim"> · {formatDate(moment.episode.date)}</span>
        </li>
      ))}
    </ul>
  );
}

function EventRow({ event }: { event: TimelineEvent }) {
  const [main, ...more] = eventMoments(event);
  return (
    <li className={`event event-${event.kind}`}>
      <span className="event-date">{eventDate(event)}</span>
      <div className="event-body">
        <p className="row-title">
          {event.title}
          {event.uncertain && <span className="dim"> (niepewne)</span>}
        </p>
        {main ? (
          <Link className="event-episode" href={paths.episode(main.episode.videoId, main.startSeconds)}>
            <Thumb videoId={main.episode.videoId} title={main.episode.title} />
            <span className="row-text">{event.description}</span>
          </Link>
        ) : (
          <p className="row-text">{event.description}</p>
        )}
        {more.length > 0 && <MomentLinks moments={more} />}
      </div>
    </li>
  );
}

export function Timeline() {
  const events = useTimeline();
  const pool = useGamePool();
  return (
    <div className="page page-narrow">
      <h1>Historia kanału</h1>
      <p className="lead">Od „Dzień dobry” w lutym 2011 do wczorajszego odcinka. Słupki to liczba odcinków w archiwum w danym roku.</p>
      {pool && <YearChart episodes={pool} />}
      <ol className="timeline">
        {(events ?? []).map((event) => (
          <EventRow key={`${event.date}-${event.title}`} event={event} />
        ))}
      </ol>
    </div>
  );
}
