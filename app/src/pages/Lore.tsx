import { useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { PhraseHighlight } from "../components/Highlight.tsx";
import { RankedCount } from "../components/RankedCount.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { countByYear, YearChart } from "../components/YearChart.tsx";
import { useLoreEntry, useLoreList, useLoreTrending } from "../data/lore.ts";
import type { LoreEntry, LoreOccurrence } from "../data/types.ts";
import { excerptAround, foldForSearch } from "../lib/excerpt.ts";
import { episodesLabel, formatDate, formatTimestamp, yearOf } from "../lib/format.ts";
import { tierName, TIERS_DESCENDING } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";

type Kind = LoreEntry["kind"];

const KIND_LABELS: Record<Kind, string> = { joke: "Żarty i powiedzonka", topic: "Tematy, które wracają" };

const THUMB_SIZES = "(max-width: 720px) 128px, 192px";

function TierBadge({ tier }: { tier: number }) {
  return <span className={`tier tier-${tier}`}>{tierName(tier)}</span>;
}

function KindSwitch({ kind, onChange }: { kind: Kind; onChange: (kind: Kind) => void }) {
  return (
    <div className="tabs" role="tablist">
      {(Object.keys(KIND_LABELS) as Kind[]).map((option) => (
        <button key={option} type="button" role="tab" aria-selected={kind === option} onClick={() => onChange(option)}>
          {KIND_LABELS[option]}
        </button>
      ))}
    </div>
  );
}

const TIER_PREVIEW = 12;

function matchesQuery(entry: LoreEntry, query: string) {
  const needle = foldForSearch(query.trim());
  return !needle || [entry.name, ...entry.aliases].some((name) => foldForSearch(name).includes(needle));
}

function byLastSeen(a: LoreEntry, b: LoreEntry) {
  return (b.lastSeen.episode.date ?? "").localeCompare(a.lastSeen.episode.date ?? "");
}

function LoreRow({ entry }: { entry: LoreEntry }) {
  return (
    <li>
      <Link className="row-link" href={paths.loreEntry(entry.slug)}>
        <span className="row-title">{entry.name}</span>
        <span className="row-text clamp-2">{entry.description}</span>
        <span className="row-meta">
          {episodesLabel(entry.episodeCount)}, od {formatDate(entry.first.episode.date)}, ostatnio {formatDate(entry.lastSeen.episode.date)}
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
      <h2 className="tier-heading">
        <TierBadge tier={tier} /> <span className="meta">{entries.length}</span>
      </h2>
      <ul className="rows lore-rows">
        {visible.map((entry) => (
          <LoreRow key={entry.slug} entry={entry} />
        ))}
      </ul>
      {visible.length < entries.length && (
        <button type="button" className="text-button tier-more" onClick={() => setExpanded(true)}>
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
      <div className="list-controls">
        <KindSwitch kind={kind} onChange={setKind} />
        <input className="input" type="search" placeholder="Szukaj hasła" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Szukaj hasła" />
      </div>
      {entries && matching.length === 0 && <ChlopaNieMa title="Takiego hasła nie ma." />}
      {TIERS_DESCENDING.map((tier) => {
        const inTier = matching.filter((entry) => entry.tier === tier);
        return inTier.length > 0 ? <TierSection key={`${kind}-${tier}`} tier={tier} entries={inTier} expandAll={query.trim().length > 0} /> : null;
      })}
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

function firstSpokenPhrase(text: string, phrases: string[]) {
  const folded = foldForSearch(text);
  return phrases.find((phrase) => folded.includes(foldForSearch(phrase))) ?? phrases[0];
}

type Appearance = NonNullable<LoreEntry["lastSeen"]>;

function AppearanceRow({ label, appearance }: { label: string; appearance: Appearance }) {
  const { episode, startSeconds } = appearance;
  return (
    <li>
      <Link href={paths.episode(episode.videoId, startSeconds)}>
        <Thumb videoId={episode.videoId} title={episode.title} badge={startSeconds === null ? undefined : formatTimestamp(startSeconds)} sizes={THUMB_SIZES} />
        <span>
          <span className="row-title">{episode.title}</span>
          <span className="row-meta">
            {label}: {formatDate(episode.date)}
          </span>
        </span>
      </Link>
    </li>
  );
}

function OccurrenceRow({ occurrence, phrases }: { occurrence: LoreOccurrence; phrases: string[] }) {
  const { episode, startSeconds, text } = occurrence;
  return (
    <li>
      <Link className="timed-link" href={paths.episode(episode.videoId, startSeconds)}>
        <span className="time">{startSeconds === null ? "odcinek" : formatTimestamp(startSeconds)}</span>
        <span>
          <span className="row-text">
            <PhraseHighlight text={excerptAround(text, firstSpokenPhrase(text, phrases))} phrases={phrases} />
          </span>
          <span className="row-meta">
            {episode.title} ({formatDate(episode.date)})
          </span>
        </span>
      </Link>
    </li>
  );
}

function RecentNote({ count }: { count: number }) {
  return (
    <span className="meta">{count > 0 ? `W ostatnich 12 miesiącach: ${episodesLabel(count)}.` : "W ostatnich 12 miesiącach nie padło."}</span>
  );
}

function Occurrences({ entry, occurrences }: { entry: LoreEntry; occurrences: LoreOccurrence[] }) {
  const phrases = [entry.name, ...entry.aliases];
  const firstYear = yearOf(entry.first.episode.date) ?? 2011;
  const spansYears = firstYear < new Date().getFullYear();
  return (
    <section className="section" aria-labelledby="occurrences-title">
      <h2 id="occurrences-title" className="section-title">
        Wszystkie wystąpienia <span className="meta">{occurrences.length}</span>
      </h2>
      {spansYears && (
        <YearChart counts={countByYear(occurrences.map((occurrence) => occurrence.episode.date))} from={firstYear} label="Wystąpienia w kolejnych latach" />
      )}
      {groupOccurrencesByYear(occurrences).map(([year, items]) => (
        <section key={year}>
          <h3 className="year-head">
            {year} <span className="meta">{items.length}</span>
          </h3>
          <ul className="rows occurrence-rows">
            {items.map((occurrence) => (
              <OccurrenceRow key={`${occurrence.episode.videoId}-${occurrence.startSeconds}`} occurrence={occurrence} phrases={phrases} />
            ))}
          </ul>
        </section>
      ))}
    </section>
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
  const { first, lastSeen } = entry;
  return (
    <div className="page page-narrow">
      <p className="crumbs">
        <Link href={paths.lore()}>Lekkopedia</Link>
      </p>
      <h1>{entry.name}</h1>
      <p className="entry-meta">
        <TierBadge tier={entry.tier} />
        <span className="meta">
          {episodesLabel(entry.episodeCount)}, miejsce {entry.rank} w rankingu
        </span>
        {entry.recentCount !== undefined && <RecentNote count={entry.recentCount} />}
      </p>
      <p className="lead">{entry.description}</p>
      {entry.origin !== "nie wiadomo" && <p className="lead">{entry.origin}</p>}
      <ul className="episode-rows entry-appearances">
        <AppearanceRow label="Pierwsze wystąpienie" appearance={first} />
        {lastSeen && lastSeen.episode.videoId !== first.episode.videoId && <AppearanceRow label="Ostatnio" appearance={lastSeen} />}
      </ul>
      <Occurrences entry={entry} occurrences={occurrences} />
    </div>
  );
}

type RankingProps = { title: string; note?: string; entries: LoreEntry[]; countOf: (entry: LoreEntry) => number };

function RankingList({ title, note, entries, countOf }: RankingProps) {
  const max = Math.max(1, ...entries.map(countOf));
  return (
    <section className="ranking">
      <h2>{title}</h2>
      {note && <p className="meta ranking-note">{note}</p>}
      <ol className="rows">
        {entries.map((entry, index) => (
          <li key={entry.slug}>
            <Link className="row-link ranked ranking-row" href={paths.loreEntry(entry.slug)}>
              <span className="ranking-place">{index + 1}</span>
              <span>
                <span className="row-title">{entry.name}</span>
                <span className="share-bar" style={{ width: `${(countOf(entry) / max) * 100}%` }} />
              </span>
              <RankedCount count={countOf(entry)} />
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
