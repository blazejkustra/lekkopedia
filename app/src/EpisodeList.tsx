import { useState } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";
import { formatDate, formatTimestamp } from "./format.ts";
import { episodeHref } from "./routes.ts";

type Sort = "newest" | "oldest" | "numberAsc" | "numberDesc";

const SORT_LABELS: Record<Sort, string> = {
  newest: "Najnowsze",
  oldest: "Najstarsze",
  numberAsc: "Numer rosnąco",
  numberDesc: "Numer malejąco",
};

const PAGE_SIZE = 100;

function EpisodeTable({ episodes }: { episodes: Array<Doc<"episodes">> }) {
  return (
    <table className="episode-table">
      <thead>
        <tr>
          <th>Nr</th>
          <th>Tytuł</th>
          <th>Data</th>
          <th>Czas</th>
        </tr>
      </thead>
      <tbody>
        {episodes.map((episode) => (
          <tr key={episode._id}>
            <td className="numeric">{episode.number ?? ""}</td>
            <td>
              <a href={episodeHref(episode.videoId)}>{episode.title}</a>
            </td>
            <td className="numeric">{formatDate(episode.date)}</td>
            <td className="numeric">{formatTimestamp(episode.durationSeconds)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SortedEpisodes({ sort }: { sort: Sort }) {
  const { results, status, loadMore } = usePaginatedQuery(api.episodes.list, { sort }, { initialNumItems: PAGE_SIZE });
  return (
    <>
      <EpisodeTable episodes={results} />
      {status === "LoadingFirstPage" && <p>Wczytywanie…</p>}
      {status === "CanLoadMore" && (
        <button type="button" onClick={() => loadMore(PAGE_SIZE)}>
          Pokaż więcej
        </button>
      )}
    </>
  );
}

function FilteredEpisodes({ term }: { term: string }) {
  const episodes = useQuery(api.episodes.searchTitles, { term });
  if (episodes === undefined) {
    return <p>Wczytywanie…</p>;
  }
  if (episodes.length === 0) {
    return <p>Brak odcinków o takim tytule.</p>;
  }
  return <EpisodeTable episodes={episodes} />;
}

export function EpisodeList() {
  const [sort, setSort] = useState<Sort>("oldest");
  const [filter, setFilter] = useState("");
  const term = filter.trim();
  return (
    <section>
      <h1>Odcinki</h1>
      <div className="list-controls">
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filtruj po tytule"
          aria-label="Filtruj po tytule"
        />
        <label>
          Sortuj:{" "}
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} disabled={term !== ""}>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {term ? <FilteredEpisodes term={term} /> : <SortedEpisodes sort={sort} />}
    </section>
  );
}
