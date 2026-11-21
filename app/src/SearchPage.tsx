import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { formatDate, formatTimestamp, youtubeUrl } from "./format.ts";
import { Highlight } from "./Highlight.tsx";
import { episodeHref } from "./routes.ts";

type EpisodeInfo = { videoId: string; title: string; date?: string } | null;

function ResultHeader({ episode, seconds }: { episode: EpisodeInfo; seconds: number }) {
  if (!episode) {
    return null;
  }
  return (
    <div className="result-header">
      <a href={episodeHref(episode.videoId, seconds)}>
        {episode.title}, {formatTimestamp(seconds)}
      </a>
      <span className="meta"> {formatDate(episode.date)} · </span>
      <a className="meta" href={youtubeUrl(episode.videoId, seconds)} target="_blank" rel="noreferrer">
        YouTube
      </a>
    </div>
  );
}

export function SearchPage({ term }: { term: string }) {
  const results = useQuery(api.search.all, { term });
  if (term.trim().length < 2) {
    return <p>Wpisz co najmniej dwa znaki.</p>;
  }
  if (results === undefined) {
    return <p>Szukam…</p>;
  }
  const { topics, segments } = results;
  return (
    <section className="search-results">
      <h1>Wyniki dla „{term}”</h1>
      <h2>Tematy ({topics.length})</h2>
      {topics.length === 0 && <p>Brak pasujących tematów.</p>}
      <ul>
        {topics.map((topic) => (
          <li key={topic._id}>
            <ResultHeader episode={topic.episode} seconds={topic.startSeconds} />
            <strong>
              <Highlight text={topic.title} term={term} />
            </strong>
            <p>
              <Highlight text={topic.summary} term={term} />
            </p>
          </li>
        ))}
      </ul>
      <h2>Fragmenty transkrypcji ({segments.length})</h2>
      {segments.length === 0 && <p>Brak pasujących fragmentów.</p>}
      <ul>
        {segments.map((segment) => (
          <li key={segment._id}>
            <ResultHeader episode={segment.episode} seconds={segment.startSeconds} />
            <p>
              <Highlight text={segment.text} term={term} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
