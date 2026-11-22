import { useEffect, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Highlight } from "../components/Highlight.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { useDebounced, useSearch, type SearchResult, type SegmentHit, type TopicHit } from "../data/archive.ts";
import type { EpisodeRef } from "../data/types.ts";
import { formatDate, formatTimestamp } from "../lib/format.ts";
import { useSearchChips } from "../data/searchChips.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

type Moment = { key: string; startSeconds: number; title: string | null; text: string };
type EpisodeGroup = { episode: EpisodeRef; moments: Moment[] };

function topicMoment(topic: TopicHit): Moment {
  return { key: topic._id, startSeconds: topic.startSeconds, title: topic.title, text: topic.summary };
}

const EXCERPT_BEFORE = 90;
const EXCERPT_LENGTH = 260;

function foldForSearch(text: string) {
  return text.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function excerptAround(text: string, term: string) {
  if (text.length <= EXCERPT_LENGTH) {
    return text;
  }
  const folded = foldForSearch(text);
  const phraseAt = folded.indexOf(foldForSearch(term.trim()));
  const wordAt = folded.indexOf(foldForSearch(term.trim().split(/\s+/)[0] ?? ""));
  const position = phraseAt >= 0 ? phraseAt : wordAt;
  const start = Math.max(0, position - EXCERPT_BEFORE);
  const end = Math.min(text.length, start + EXCERPT_LENGTH);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

function segmentMoment(segment: SegmentHit, term: string): Moment {
  return { key: segment._id, startSeconds: segment.startSeconds, title: null, text: excerptAround(segment.text, term) };
}

function groupByEpisode(hits: Array<{ episode: EpisodeRef | null; moment: Moment }>) {
  const groups = new Map<string, EpisodeGroup>();
  for (const { episode, moment } of hits) {
    if (!episode) {
      continue;
    }
    const group = groups.get(episode.videoId) ?? { episode, moments: [] };
    group.moments.push(moment);
    groups.set(episode.videoId, group);
  }
  return [...groups.values()];
}

function isPhrase(hit: { match?: string }) {
  return hit.match === "phrase";
}

function buildSections(result: SearchResult, term: string) {
  const topics = result.topics.map((topic) => ({ hit: topic, episode: topic.episode, moment: topicMoment(topic) }));
  const segments = result.segments.map((segment) => ({ hit: segment, episode: segment.episode, moment: segmentMoment(segment, term) }));
  return [
    { label: "Dokładnie ta fraza", groups: groupByEpisode([...topics, ...segments].filter((item) => isPhrase(item.hit))) },
    { label: "Tematy", groups: groupByEpisode(topics.filter((item) => !isPhrase(item.hit))) },
    { label: "Padło w rozmowie", groups: groupByEpisode(segments.filter((item) => !isPhrase(item.hit))) },
  ].filter((section) => section.groups.length > 0);
}

function momentCount(groups: EpisodeGroup[]) {
  return groups.reduce((sum, group) => sum + group.moments.length, 0);
}

function GroupRow({ group, term }: { group: EpisodeGroup; term: string }) {
  const { episode, moments } = group;
  const first = moments[0];
  return (
    <li className="hit-group">
      <Link className="hit-thumb" href={paths.episode(episode.videoId, first.startSeconds)} tabIndex={-1} aria-hidden="true">
        <Thumb videoId={episode.videoId} title={episode.title} badge={formatTimestamp(first.startSeconds)} sizes="(max-width: 640px) 112px, 176px" />
      </Link>
      <div className="hit-head">
        <Link className="hit-episode" href={paths.episode(episode.videoId)}>
          {episode.title}
        </Link>
        <span className="row-meta">{formatDate(episode.date)}</span>
      </div>
      <ul className="hit-moments">
          {moments.map((moment) => (
            <li key={moment.key}>
              <Link href={paths.episode(episode.videoId, moment.startSeconds)}>
                <span className="time">{formatTimestamp(moment.startSeconds)}</span>
                <span className="hit-text">
                  {moment.title && (
                    <strong>
                      <Highlight text={moment.title} term={term} />{" "}
                    </strong>
                  )}
                  <Highlight text={moment.text} term={term} />
                </span>
              </Link>
            </li>
          ))}
      </ul>
    </li>
  );
}

function Results({ term }: { term: string }) {
  const result = useSearch(term);
  if (result === undefined) {
    return <p className="dim">szukam…</p>;
  }
  const sections = buildSections(result, term);
  if (sections.length === 0) {
    return (
      <ChlopaNieMa>
        <p>Nic nie pasuje do „{term}”. Spróbuj słowa, które mogło paść w rozmowie, albo krótszej frazy.</p>
      </ChlopaNieMa>
    );
  }
  return (
    <div className="results">
      <p className="results-head">
        <Link href={paths.counter(term)}>ile razy padło</Link>
      </p>
      {sections.map((section) => (
        <section key={section.label}>
          <h2 className="label">
            {section.label} <span>{momentCount(section.groups)}</span>
          </h2>
          <ul className="hit-groups">
            {section.groups.map((group) => (
              <GroupRow key={group.episode.videoId} group={group} term={term} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function useUrlSync(term: string) {
  useEffect(() => {
    const target = paths.search(term.trim());
    if (`${window.location.pathname}${window.location.search}` !== target) {
      navigate(target, { replace: true });
    }
  }, [term]);
}

export function Search({ initialTerm }: { initialTerm: string }) {
  const [term, setTerm] = useState(initialTerm);
  const chips = useSearchChips();
  const debounced = useDebounced(term, 250);
  useUrlSync(debounced);
  const hasTerm = debounced.trim().length >= 2;
  return (
    <div className="page page-search">
      <SearchBox value={term} onChange={setTerm} autoFocus />
      {hasTerm ? (
        <Results term={debounced} />
      ) : (
        <div className="search-empty">
          <p className="label">Spróbuj</p>
          <div className="chips">
            {chips.map((example) => (
              <button key={example} type="button" onClick={() => setTerm(example)}>
                {example}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
