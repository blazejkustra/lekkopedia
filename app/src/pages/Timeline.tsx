import { useMemo } from "react";
import { Thumb } from "../components/Thumb.tsx";
import { countByYear, YearChart } from "../components/YearChart.tsx";
import { useGamePool, useTimeline } from "../data/content.ts";
import type { GameEpisode, TimelineEvent } from "../data/types.ts";
import { formatDate } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";

const FIRST_YEAR = 2011;

function EpisodesChart({ episodes }: { episodes: GameEpisode[] }) {
  const counts = useMemo(() => countByYear(episodes.map((episode) => episode.date)), [episodes]);
  return <YearChart counts={counts} from={FIRST_YEAR} label="Odcinki w archiwum w kolejnych latach" />;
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
          <Link href={paths.episode(moment.episode.videoId, moment.startSeconds)}>{moment.episode.title}</Link> ({formatDate(moment.episode.date)})
        </li>
      ))}
    </ul>
  );
}

function EventEpisode({ moment }: { moment: Moment }) {
  const { episode, startSeconds } = moment;
  return (
    <Link className="event-episode" href={paths.episode(episode.videoId, startSeconds)}>
      <Thumb videoId={episode.videoId} title={episode.title} sizes="(max-width: 720px) 128px, 192px" />
      <span>
        <span className="event-episode-title">{episode.title}</span>
        <span className="row-meta">{formatDate(episode.date)}</span>
      </span>
    </Link>
  );
}

function EventRow({ event }: { event: TimelineEvent }) {
  const [main, ...more] = eventMoments(event);
  return (
    <li className="event">
      <p className="event-date">{eventDate(event)}</p>
      <div>
        <h2 className="row-title">
          {event.title}
          {event.uncertain && <span className="meta event-uncertain"> (niepewne)</span>}
        </h2>
        <p className="event-description">{event.description}</p>
        {main && <EventEpisode moment={main} />}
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
      {pool && <EpisodesChart episodes={pool} />}
      <ol className="rows timeline">
        {(events ?? []).map((event) => (
          <EventRow key={`${event.date}-${event.title}`} event={event} />
        ))}
      </ol>
    </div>
  );
}
