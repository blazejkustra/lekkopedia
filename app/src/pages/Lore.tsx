import { useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { useLoreEntry, useLoreList, useLoreTrending } from "../data/lore.ts";
import type { LoreEntry, LoreOccurrence } from "../data/types.ts";
import { episodesLabel, formatDate, formatTimestamp, yearOf } from "../lib/format.ts";
import { tierName, TIERS_DESCENDING } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";

type Kind = LoreEntry["kind"];

const KIND_LABELS: Record<Kind, string> = { joke: "Żarty i powiedzonka", topic: "Tematy, które wracają" };

function TierBadge({ tier }: { tier: number }) {
  return <span className={`tier tier-${tier}`}>{tierName(tier)}</span>;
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

const TIER_PREVIEW = 12;

function foldName(value: string) {
  return value.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function matchesQuery(entry: LoreEntry, query: string) {
  const needle = foldName(query.trim());
  return !needle || [entry.name, ...entry.aliases].some((name) => foldName(name).includes(needle));
}

function byLastSeen(a: LoreEntry, b: LoreEntry) {
  return (b.lastSeen.episode.date ?? "").localeCompare(a.lastSeen.episode.date ?? "");
}

function LoreRow({ entry }: { entry: LoreEntry }) {
  return (
    <li>
      <Link href={paths.loreEntry(entry.slug)}>
        <span className="lore-name">{entry.name}</span>
        <span className="row-text clamp-2">{entry.description}</span>
        <span className="row-meta">
          {episodesLabel(entry.episodeCount)} · od {formatDate(entry.first.episode.date)} · ostatnio {formatDate(entry.lastSeen.episode.date)}
        </span>
      </Link>
    </li>
  );
}

function TierSection({ tier, entries, expandAll }: { tier: number; entries: LoreEntry[]; expandAll: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded || expandAll ? entries : entries.slice(0, TIER_PREVIEW);
  return (
    <section className="tier-section">
      <h2>
        <TierBadge tier={tier} /> <span className="dim tier-count">{entries.length}</span>
      </h2>
      <ul className="lore-list">
        {visible.map((entry) => (
          <LoreRow key={entry.slug} entry={entry} />
        ))}
      </ul>
      {visible.length < entries.length && (
        <button type="button" className="show-more" onClick={() => setExpanded(true)}>
          Pokaż wszystkie ({entries.length})
        </button>
      )}
    </section>
  );
}

export function LoreIndex() {
  const [kind, setKind] = useState<Kind>("joke");
  const [query, setQuery] = useState("");
  const entries = useLoreList(kind);
  const matching = (entries ?? []).filter((entry) => matchesQuery(entry, query)).sort(byLastSeen);
  return (
    <div className="page page-narrow">
      <h1>Lekkopedia</h1>
      <p className="lead">
        Hasła, bez których żaden widz nie zrozumie komentarzy. Każde z pierwszym wystąpieniem i listą wszystkich momentów. Najczęstsze są w{" "}
        <Link href={paths.ranking()}>rankingu</Link>.
      </p>
      <KindSwitch kind={kind} onChange={setKind} />
      <input className="filter" type="search" placeholder="Szukaj hasła" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Szukaj hasła" />
      {entries && matching.length === 0 && <ChlopaNieMa title="Takiego hasła nie ma." />}
      {TIERS_DESCENDING.map((tier) => {
        const inTier = matching.filter((entry) => entry.tier === tier);
        return inTier.length > 0 ? <TierSection key={`${kind}-${tier}`} tier={tier} entries={inTier} expandAll={query.trim().length > 0} /> : null;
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

type Appearance = NonNullable<LoreEntry["lastSeen"]>;

function AppearanceCard({ label, appearance }: { label: string; appearance: Appearance }) {
  const { episode, startSeconds } = appearance;
  return (
    <Link className="appearance" href={paths.episode(episode.videoId, startSeconds)}>
      <Thumb videoId={episode.videoId} title={episode.title} badge={startSeconds === null ? undefined : formatTimestamp(startSeconds)} sizes="200px" />
      <span>
        <span className="dim">{label}</span>
        <span className="row-title">{episode.title}</span>
        <span className="row-meta">{formatDate(episode.date)}</span>
      </span>
    </Link>
  );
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
  const { first } = entry;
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
      <div className="appearances">
        <AppearanceCard label="Pierwsze wystąpienie" appearance={first} />
        {entry.lastSeen && entry.lastSeen.episode.videoId !== first.episode.videoId && (
          <AppearanceCard label="Ostatnio" appearance={entry.lastSeen} />
        )}
      </div>
      {entry.recentCount !== undefined && (
        <p className="dim">
          {entry.recentCount > 0 ? `W ostatnich 12 miesiącach: ${episodesLabel(entry.recentCount)}.` : "W ostatnich 12 miesiącach nie padło."}
        </p>
      )}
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

type RankingProps = { title: string; note?: string; entries: LoreEntry[]; countOf: (entry: LoreEntry) => number };

function RankingList({ title, note, entries, countOf }: RankingProps) {
  const max = Math.max(1, ...entries.map(countOf));
  return (
    <section className="ranking">
      <h2>{title}</h2>
      {note && <p className="row-meta">{note}</p>}
      <ol>
        {entries.map((entry, index) => (
          <li key={entry.slug}>
            <Link href={paths.loreEntry(entry.slug)}>
              <span className="ranking-place">{index + 1}</span>
              <span className="ranking-name">{entry.name}</span>
              <span className="ranking-count">{countOf(entry)}</span>
              <span className="ranking-bar" style={{ width: `${(countOf(entry) / max) * 100}%` }} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function episodeCountOf(entry: LoreEntry) {
  return entry.episodeCount;
}

function recentCountOf(entry: LoreEntry) {
  return entry.recentCount ?? 0;
}

export function Ranking() {
  const jokes = useLoreList("joke");
  const trending = useLoreTrending(15);
  const topics = useLoreList("topic");
  return (
    <div className="page">
      <h1>Ranking</h1>
      <p className="lead">Policzone po liczbie odcinków, w których coś padło. Na czasie liczy tylko ostatnie 12 miesięcy.</p>
      <div className="ranking-columns">
        {trending && <RankingList title="Na czasie" note="Odcinki z ostatnich 12 miesięcy" entries={trending} countOf={recentCountOf} />}
        {jokes && <RankingList title="Wszech czasów" note="Wszystkie odcinki od 2011 roku" entries={jokes} countOf={episodeCountOf} />}
      </div>
      {topics && <RankingList title="Tematy powtarzane w wielu odcinkach" entries={topics} countOf={episodeCountOf} />}
    </div>
  );
}
