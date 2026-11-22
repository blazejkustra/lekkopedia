import { useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { useLoreEntry, useLoreList } from "../data/planned.ts";
import type { LoreEntry, LoreOccurrence } from "../data/types.ts";
import { episodesLabel, formatDate, formatTimestamp, yearOf } from "../lib/format.ts";
import { TIER_NAMES, TIERS_DESCENDING } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";

type Kind = LoreEntry["kind"];

const KIND_LABELS: Record<Kind, string> = { joke: "Żarty i powiedzonka", topic: "Tematy, które wracają" };

function TierBadge({ tier }: { tier: LoreEntry["tier"] }) {
  return <span className={`tier tier-${tier}`}>{TIER_NAMES[tier]}</span>;
}

function KindSwitch({ kind, onChange }: { kind: Kind; onChange: (kind: Kind) => void }) {
  return (
    <div className="segmented" role="tablist">
      {(Object.keys(KIND_LABELS) as Kind[]).map((option) => (
        <button key={option} type="button" role="tab" aria-selected={kind === option} onClick={() => onChange(option)}>
          {KIND_LABELS[option]}
        </button>
      ))}
    </div>
  );
}

export function LoreIndex() {
  const [kind, setKind] = useState<Kind>("joke");
  const entries = useLoreList(kind);
  return (
    <div className="page page-narrow">
      <h1>Lekkopedia</h1>
      <p className="lead">
        Hasła, bez których żaden widz nie zrozumie komentarzy. Każde z pierwszym wystąpieniem i listą wszystkich momentów.{" "}
        <Link href={paths.ranking()}>Ranking</Link>
      </p>
      <KindSwitch kind={kind} onChange={setKind} />
      {TIERS_DESCENDING.map((tier) => {
        const inTier = (entries ?? []).filter((entry) => entry.tier === tier);
        if (inTier.length === 0) {
          return null;
        }
        return (
          <section key={tier} className="tier-section">
            <h2>
              <TierBadge tier={tier} />
            </h2>
            <ul className="lore-list">
              {inTier.map((entry) => (
                <li key={entry.slug}>
                  <Link href={paths.loreEntry(entry.slug)}>
                    <span className="lore-name">{entry.name}</span>
                    <span className="row-text clamp-2">{entry.description}</span>
                    <span className="row-meta">
                      {episodesLabel(entry.episodeCount)} · od {formatDate(entry.first.episode.date)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function YearBars({ occurrences }: { occurrences: LoreOccurrence[] }) {
  const counts = new Map<number, number>();
  for (const occurrence of occurrences) {
    const year = yearOf(occurrence.episode.date);
    if (year !== null) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  const years = Array.from({ length: new Date().getFullYear() - 2010 }, (_, index) => 2011 + index);
  const max = Math.max(1, ...counts.values());
  return (
    <div className="year-bars" aria-label="Wystąpienia w kolejnych latach">
      {years.map((year) => (
        <span key={year} className="year-bar" title={`${year}: ${counts.get(year) ?? 0}`}>
          <span style={{ height: `${((counts.get(year) ?? 0) / max) * 100}%` }} />
          <small>{String(year).slice(2)}</small>
        </span>
      ))}
    </div>
  );
}

function groupOccurrencesByYear(occurrences: LoreOccurrence[]) {
  const years = new Map<string, LoreOccurrence[]>();
  for (const occurrence of occurrences) {
    const year = occurrence.episode.date?.slice(0, 4) ?? "?";
    years.set(year, [...(years.get(year) ?? []), occurrence]);
  }
  return [...years.entries()];
}

function OccurrenceRow({ occurrence }: { occurrence: LoreOccurrence }) {
  const { episode, startSeconds } = occurrence;
  return (
    <li>
      <Link href={paths.episode(episode.videoId, startSeconds)}>
        <span className="time">{startSeconds === null ? "odcinek" : formatTimestamp(startSeconds)}</span>
        <span>
          <span className="row-title">{episode.title}</span>
          <span className="row-text clamp-2">{occurrence.text}</span>
          <span className="row-meta">{formatDate(episode.date)}</span>
        </span>
      </Link>
    </li>
  );
}

export function LoreEntryPage({ slug }: { slug: string }) {
  const record = useLoreEntry(slug);
  if (record === undefined) {
    return <p className="page dim">wczytywanie…</p>;
  }
  if (record === null) {
    return (
      <div className="page">
        <ChlopaNieMa title="Takiego hasła nie ma.">
          <p>
            Może jeszcze nie trafiło do <Link href={paths.lore()}>Lekkopedii</Link>.
          </p>
        </ChlopaNieMa>
      </div>
    );
  }
  const { entry, occurrences } = record;
  const first = entry.first;
  return (
    <div className="page page-narrow">
      <p className="crumbs">
        <Link href={paths.lore()}>Lekkopedia</Link>
      </p>
      <h1>{entry.name}</h1>
      <p>
        <TierBadge tier={entry.tier} /> <span className="dim">{episodesLabel(entry.episodeCount)}, miejsce {entry.rank} w rankingu</span>
      </p>
      <p className="lead">{entry.description}</p>
      {entry.origin !== "nie wiadomo" && <p>{entry.origin}</p>}
      <Link className="first-appearance" href={paths.episode(first.episode.videoId, first.startSeconds)}>
        <Thumb videoId={first.episode.videoId} title={first.episode.title} badge={first.startSeconds === null ? undefined : formatTimestamp(first.startSeconds)} sizes="200px" />
        <span>
          <span className="dim">Pierwsze wystąpienie</span>
          <span className="row-title">{first.episode.title}</span>
          <span className="row-meta">{formatDate(first.episode.date)}</span>
        </span>
      </Link>
      <YearBars occurrences={occurrences} />
      <h2 className="label">
        Wszystkie wystąpienia <span>{occurrences.length}</span>
      </h2>
      {groupOccurrencesByYear(occurrences).map(([year, items]) => (
        <section key={year} className="year-group">
          <h3>{year}</h3>
          <ul className="moment-rows">
            {items.map((occurrence) => (
              <OccurrenceRow key={`${occurrence.episode.videoId}-${occurrence.startSeconds}`} occurrence={occurrence} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function RankingList({ title, entries }: { title: string; entries: LoreEntry[] }) {
  const max = Math.max(1, ...entries.map((entry) => entry.count));
  return (
    <section className="ranking">
      <h2>{title}</h2>
      <ol>
        {entries.map((entry) => (
          <li key={entry.slug}>
            <Link href={paths.loreEntry(entry.slug)}>
              <span className="ranking-place">{entry.rank}</span>
              <span className="ranking-name">{entry.name}</span>
              <span className="ranking-count">{entry.count}</span>
              <span className="ranking-bar" style={{ width: `${(entry.count / max) * 100}%` }} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Ranking() {
  const jokes = useLoreList("joke");
  const topics = useLoreList("topic");
  return (
    <div className="page page-narrow">
      <h1>Ranking</h1>
      <p className="lead">Policzone po liczbie odcinków, w których coś padło. Pani Kasia prowadzi od 2011 roku i nie zamierza oddać miejsca.</p>
      {jokes && <RankingList title="Najczęstsze żarty" entries={jokes} />}
      {topics && <RankingList title="Tematy powtarzane w wielu odcinkach" entries={topics} />}
    </div>
  );
}
