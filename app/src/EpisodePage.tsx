import { useEffect } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Doc, Id } from "../convex/_generated/dataModel";
import { formatDate, formatTimestamp, youtubeUrl } from "./format.ts";
import { Player, usePlayer } from "./Player.tsx";
import { TimeLink } from "./TimeLink.tsx";

const SEGMENT_PAGE = 300;

type SeekProps = { videoId: string; onSeek: (seconds: number) => void };

function Outline({ episode, topics, videoId, onSeek }: SeekProps & { episode: Doc<"episodes">; topics: Array<Doc<"topics">> }) {
  return (
    <>
      {episode.summary && <p className="summary">{episode.summary}</p>}
      {topics.length > 0 && (
        <>
          <h2>Tematy</h2>
          <ol className="topics">
            {topics.map((topic) => (
              <li key={topic._id}>
                <TimeLink videoId={videoId} seconds={topic.startSeconds} onSeek={onSeek} />
                <div>
                  <strong>{topic.title}</strong>
                  <p>{topic.summary}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {episode.people.length > 0 && (
        <>
          <h2>Osoby</h2>
          <p>{episode.people.join(", ")}</p>
        </>
      )}
      {episode.quotes.length > 0 && (
        <>
          <h2>Cytaty</h2>
          <ul className="quotes">
            {episode.quotes.map((quote) => (
              <li key={quote.startSeconds + quote.text}>
                <TimeLink videoId={videoId} seconds={quote.startSeconds} onSeek={onSeek} /> „{quote.text}”
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function isActiveSegment(segment: Doc<"transcriptSegments">, seconds: number | null) {
  return seconds !== null && segment.startSeconds <= seconds && seconds < segment.endSeconds + 0.5;
}

function useScrollToSegment(seconds: number | null, ready: boolean) {
  useEffect(() => {
    if (seconds === null || !ready) {
      return;
    }
    const active = document.querySelector(".segment.active");
    active?.scrollIntoView({ block: "center" });
  }, [seconds, ready]);
}

function Transcript({ episodeId, videoId, onSeek, seconds }: SeekProps & { episodeId: Id<"episodes">; seconds: number | null }) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.episodes.transcript,
    { episodeId },
    { initialNumItems: SEGMENT_PAGE },
  );
  useEffect(() => {
    if (status === "CanLoadMore") {
      loadMore(SEGMENT_PAGE);
    }
  }, [status, loadMore]);
  useScrollToSegment(seconds, status === "Exhausted");

  if (status === "LoadingFirstPage") {
    return <p>Wczytywanie transkrypcji…</p>;
  }
  if (results.length === 0) {
    return <p>Brak transkrypcji dla tego odcinka.</p>;
  }
  return (
    <div className="transcript">
      {results.map((segment) => (
        <p
          key={segment._id}
          className={isActiveSegment(segment, seconds) ? "segment active" : "segment"}
        >
          <TimeLink videoId={videoId} seconds={segment.startSeconds} onSeek={onSeek} />
          <span>{segment.text}</span>
        </p>
      ))}
    </div>
  );
}

export function EpisodePage({ videoId, seconds }: { videoId: string; seconds: number | null }) {
  const data = useQuery(api.episodes.get, { videoId });
  const { iframeRef, seek } = usePlayer();
  if (data === undefined) {
    return <p>Wczytywanie…</p>;
  }
  if (data === null) {
    return <p>Nie znaleziono odcinka.</p>;
  }
  const { episode, topics } = data;
  return (
    <article className="episode">
      <div className="episode-side">
        <h1>{episode.title}</h1>
        <p className="meta">
          {[formatDate(episode.date), formatTimestamp(episode.durationSeconds)].filter(Boolean).join(" · ")} ·{" "}
          <a href={youtubeUrl(videoId, 0)} target="_blank" rel="noreferrer">
            Otwórz na YouTube
          </a>
        </p>
        <Player videoId={videoId} startSeconds={seconds} iframeRef={iframeRef} />
        <Outline episode={episode} topics={topics} videoId={videoId} onSeek={seek} />
      </div>
      <section className="episode-transcript">
        <h2>Transkrypcja</h2>
        <p className="note">Automatyczne napisy YouTube, mogą zawierać błędy.</p>
        <Transcript episodeId={episode._id} videoId={videoId} onSeek={seek} seconds={seconds} />
      </section>
    </article>
  );
}
