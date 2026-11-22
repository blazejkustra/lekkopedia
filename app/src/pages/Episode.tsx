import { useEffect, useMemo, useRef, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Player, useTrackedPlayer } from "../components/Player.tsx";
import {
  activeIndex,
  sectionTranscript,
  useEpisode,
  useFullTranscript,
  type Episode as EpisodeDoc,
  type Segment,
  type Topic,
} from "../data/archive.ts";
import { useLoreForEpisode } from "../data/planned.ts";
import { formatDate, formatTimestamp, youtubeUrl } from "../lib/format.ts";
import { TIER_NAMES } from "../lib/lore.ts";
import { absoluteUrl, Link, paths } from "../lib/router.tsx";

type Seek = (seconds: number) => void;

function useSeekOnRouteChange(seconds: number | null, seek: Seek) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (seconds !== null) {
      seek(seconds);
    }
  }, [seconds, seek]);
}

function TopicStrip({ topics, duration, active, seek }: { topics: Topic[]; duration: number; active: number; seek: Seek }) {
  return (
    <div className="strip" role="list" aria-label="Mapa tematów">
      {topics.map((topic, index) => {
        const end = topics[index + 1]?.startSeconds ?? duration;
        return (
          <button
            key={topic._id}
            type="button"
            role="listitem"
            style={{ width: `${((end - topic.startSeconds) / duration) * 100}%` }}
            className={index === active ? "is-active" : undefined}
            title={`${formatTimestamp(topic.startSeconds)} ${topic.title}`}
            aria-label={`${formatTimestamp(topic.startSeconds)} ${topic.title}`}
            onClick={() => seek(topic.startSeconds)}
          />
        );
      })}
    </div>
  );
}

function TopicList({ topics, active, seek }: { topics: Topic[]; active: number; seek: Seek }) {
  return (
    <ol className="topics">
      {topics.map((topic, index) => (
        <li key={topic._id} className={index === active ? "is-active" : undefined}>
          <button type="button" onClick={() => seek(topic.startSeconds)}>
            <span className="time">{formatTimestamp(topic.startSeconds)}</span>
            <span>
              <strong>{topic.title}</strong>
              <span className="topic-summary">{topic.summary}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function scrollWithin(container: HTMLElement, element: HTMLElement) {
  const offset = element.offsetTop - container.offsetTop - container.clientHeight / 3;
  container.scrollTo({ top: offset, behavior: "smooth" });
}

function useFollow(containerRef: React.RefObject<HTMLDivElement | null>, active: number, enabled: boolean) {
  useEffect(() => {
    const container = containerRef.current;
    const element = container?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (enabled && container && element && container.scrollHeight > container.clientHeight) {
      scrollWithin(container, element);
    }
  }, [containerRef, active, enabled]);
}

function CopyMoment({ videoId, seconds }: { videoId: string; seconds: number }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(absoluteUrl(paths.episode(videoId, seconds))).then(() => setCopied(true));
  };
  return (
    <button type="button" className="copy" onClick={copy}>
      {copied ? "skopiowano" : "link"}
    </button>
  );
}

function TranscriptPanel({ episode, currentTime, seek }: { episode: EpisodeDoc; currentTime: number | null; seek: Seek }) {
  const { segments, loading } = useFullTranscript(episode._id);
  const [follow, setFollow] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const active = activeIndex<Segment>(segments, currentTime);
  useFollow(containerRef, active, follow);
  return (
    <section className="transcript">
      <div className="transcript-head">
        <h2 className="label">Transkrypcja</h2>
        <label className="follow">
          <input type="checkbox" checked={follow} onChange={(event) => setFollow(event.target.checked)} />
          podążaj za odtwarzaniem
        </label>
      </div>
      <div className="transcript-body" ref={containerRef}>
        {loading && <p className="dim">wczytywanie…</p>}
        {!loading && segments.length === 0 && <ChlopaNieMa title="Transkrypcji nie ma." />}
        {segments.map((segment, index) => (
          <p key={segment._id} data-index={index} className={index === active ? "is-active" : undefined}>
            <button type="button" className="time" onClick={() => seek(segment.startSeconds)}>
              {formatTimestamp(segment.startSeconds)}
            </button>
            <span>{segment.text}</span>
            <CopyMoment videoId={episode.videoId} seconds={segment.startSeconds} />
          </p>
        ))}
      </div>
    </section>
  );
}

function ReadingMode({ episode, topics, seek }: { episode: EpisodeDoc; topics: Topic[]; seek: Seek }) {
  const { segments, loading } = useFullTranscript(episode._id);
  const sections = useMemo(() => sectionTranscript(topics, segments, episode.durationSeconds), [topics, segments, episode.durationSeconds]);
  return (
    <article className="reading">
      {episode.quotes.length > 0 && (
        <aside className="reading-quotes">
          {episode.quotes.map((quote) => (
            <button key={quote.startSeconds} type="button" onClick={() => seek(quote.startSeconds)}>
              „{quote.text}” <span className="time">{formatTimestamp(quote.startSeconds)}</span>
            </button>
          ))}
        </aside>
      )}
      {loading && <p className="dim">wczytywanie…</p>}
      {sections.map((section) => (
        <section key={section.topic._id} className="reading-chapter">
          <h2>
            <button type="button" className="time" onClick={() => seek(section.topic.startSeconds)}>
              {formatTimestamp(section.topic.startSeconds)}
            </button>
            {section.topic.title}
          </h2>
          <p className="reading-summary">{section.topic.summary}</p>
          {section.segments.map((segment) => (
            <p key={segment._id}>{segment.text}</p>
          ))}
        </section>
      ))}
    </article>
  );
}

function LoreChips({ videoId, seek }: { videoId: string; seek: Seek }) {
  const lore = useLoreForEpisode(videoId);
  if (!lore || lore.length === 0) {
    return null;
  }
  return (
    <div className="lore-chips">
      <span className="dim">W tym odcinku:</span>
      {lore.map((item) => (
        <span key={item.slug} className="lore-chip">
          <Link href={paths.loreEntry(item.slug)} title={TIER_NAMES[item.tier]}>
            {item.name}
          </Link>
          {item.startSeconds !== null && (
            <button type="button" className="time" onClick={() => seek(item.startSeconds ?? 0)}>
              {formatTimestamp(item.startSeconds)}
            </button>
          )}
        </span>
      ))}
    </div>
  );
}

type Tab = "topics" | "transcript";

function ModeSwitch({ videoId, reading }: { videoId: string; reading: boolean }) {
  return (
    <div className="mode-switch" role="group" aria-label="Widok">
      <Link href={paths.episode(videoId)} aria-current={!reading ? "page" : undefined}>
        Tematy i transkrypcja
      </Link>
      <Link href={paths.reading(videoId)} aria-current={reading ? "page" : undefined}>
        Tryb czytania
      </Link>
    </div>
  );
}

export function Episode({ videoId, seconds, reading }: { videoId: string; seconds: number | null; reading: boolean }) {
  const data = useEpisode(videoId);
  const { iframeRef, currentTime, seek, startListening } = useTrackedPlayer(seconds);
  const [tab, setTab] = useState<Tab>("topics");
  useSeekOnRouteChange(seconds, seek);
  if (data === undefined) {
    return <p className="page dim">wczytywanie…</p>;
  }
  if (data === null) {
    return (
      <div className="page">
        <ChlopaNieMa title="Odcinka nie ma.">
          <p>Tego odcinka nie ma w archiwum. Może link jest ucięty.</p>
        </ChlopaNieMa>
      </div>
    );
  }
  const { episode, topics } = data;
  const active = activeIndex(topics, currentTime);
  return (
    <div className={reading ? "episode episode-reading" : "episode"} data-tab={tab}>
      <div className="episode-main">
        <Player className="player" videoId={videoId} startSeconds={seconds} iframeRef={iframeRef} onLoad={startListening} />
        <h1>{episode.title}</h1>
        <p className="dim episode-meta">
          {formatDate(episode.date)} · {formatTimestamp(episode.durationSeconds)} · {topics.length} tematów ·{" "}
          <a href={youtubeUrl(videoId, currentTime ?? 0)} target="_blank" rel="noreferrer">
            YouTube
          </a>
        </p>
        <LoreChips videoId={videoId} seek={seek} />
        <TopicStrip topics={topics} duration={episode.durationSeconds} active={active} seek={seek} />
        <ModeSwitch videoId={videoId} reading={reading} />
        {!reading && (
          <>
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === "topics"} onClick={() => setTab("topics")}>
                Tematy
              </button>
              <button type="button" role="tab" aria-selected={tab === "transcript"} onClick={() => setTab("transcript")}>
                Transkrypcja
              </button>
            </div>
            <div className="topics-panel">
              <TopicList topics={topics} active={active} seek={seek} />
            </div>
          </>
        )}
      </div>
      {reading ? (
        <ReadingMode episode={episode} topics={topics} seek={seek} />
      ) : (
        <TranscriptPanel episode={episode} currentTime={currentTime} seek={seek} />
      )}
    </div>
  );
}
