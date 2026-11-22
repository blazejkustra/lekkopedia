import { useMemo, useRef, useState } from "react";
import { Player } from "../components/Player.tsx";
import { useEpisode } from "../data/archive.ts";
import { useGamePool } from "../data/content.ts";
import { formatDate, formatTimestamp } from "../lib/format.ts";
import { newSeed, pick, seededRandom } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";

const INTROS = [
  "Prosto z archiwum, bez kontekstu.",
  "Pani Kasia wylosowała ten moment.",
  "Grupa na Facebooku na dziś: ten fragment.",
  "Nikt nie pamięta, że to padło. Do teraz.",
  "Jeden rabin powie, że to dobry wybór.",
];

function Moment({ videoId, seed }: { videoId: string; seed: number }) {
  const data = useEpisode(videoId);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const topic = useMemo(() => (data && data.topics.length > 0 ? pick(data.topics, seededRandom(seed)) : null), [data, seed]);
  if (data === undefined) {
    return <p className="dim">losuję…</p>;
  }
  if (!data || !topic) {
    return <p className="dim">Ten odcinek nie ma spisu treści. Losuj jeszcze raz.</p>;
  }
  return (
    <div className="moment">
      <p className="moment-intro">{pick(INTROS, seededRandom(seed + 1))}</p>
      <Player key={`${videoId}-${topic._id}`} className="player" videoId={videoId} startSeconds={topic.startSeconds} iframeRef={iframeRef} />
      <h2>{topic.title}</h2>
      <p>{topic.summary}</p>
      <p className="row-meta">
        {data.episode.title} · {formatDate(data.episode.date)} · {formatTimestamp(topic.startSeconds)}
      </p>
      <p>
        <Link href={paths.episode(videoId, topic.startSeconds)}>Otwórz z transkrypcją</Link>
      </p>
    </div>
  );
}

export function RandomMoment() {
  const pool = useGamePool();
  const [seed, setSeed] = useState(newSeed);
  const episode = useMemo(() => (pool ? pick(pool, seededRandom(seed)) : null), [pool, seed]);
  return (
    <div className="page page-narrow">
      <h1>Losuj moment</h1>
      <p className="lead">Jeden temat z jednego z {pool ? pool.length : 2825} odcinków. Klikasz i oglądasz od tej minuty.</p>
      <button type="button" className="button-primary button-big" onClick={() => setSeed(newSeed())}>
        Losuj jeszcze raz
      </button>
      {episode && <Moment videoId={episode.videoId} seed={seed} />}
    </div>
  );
}
