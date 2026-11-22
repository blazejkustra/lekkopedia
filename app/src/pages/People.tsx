import { useMemo, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Thumb } from "../components/Thumb.tsx";
import { usePeopleList, usePerson } from "../data/content.ts";
import type { Appearance, Person, PersonRole } from "../data/types.ts";
import { episodesLabel, formatDate, formatTimestamp } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";

const ROLE_LABELS: Record<PersonRole, string> = { host: "prowadzący", guest: "gość", mentioned: "wspominany" };

function foldName(value: string) {
  return value.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function matchesQuery(person: Person, query: string) {
  const needle = foldName(query.trim());
  return !needle || [person.name, ...person.aliases].some((name) => foldName(name).includes(needle));
}

function yearsLabel(person: Person) {
  const first = person.firstDate?.slice(0, 4);
  const last = person.lastDate?.slice(0, 4);
  return first === last ? first : `${first} do ${last}`;
}

export function PeopleIndex() {
  const people = usePeopleList();
  const [query, setQuery] = useState("");
  const visible = useMemo(() => (people ?? []).filter((person) => matchesQuery(person, query)), [people, query]);
  const max = Math.max(1, ...visible.filter((person) => person.role !== "host").map((person) => person.episodeCount));
  return (
    <div className="page page-narrow">
      <h1>Ludzie</h1>
      <p className="lead">Kto pada w odcinkach najczęściej. Liczymy odcinki, w których ktoś się pojawia albo jest wspominany.</p>
      <input className="filter" type="search" placeholder="Szukaj osoby" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Szukaj osoby" />
      {people && visible.length === 0 && <ChlopaNieMa title="Takiego chłopa nie ma." />}
      <ol className="people-list">
        {visible.map((person) => (
          <li key={person.slug}>
            <Link href={paths.person(person.slug)}>
              <span className="row-title">{person.name}</span>
              <span className="row-meta">
                {ROLE_LABELS[person.role]} · {episodesLabel(person.episodeCount)} · {yearsLabel(person)}
              </span>
              {person.role !== "host" && <span className="people-bar" style={{ width: `${(person.episodeCount / max) * 100}%` }} />}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function groupByYear(appearances: Appearance[]) {
  const years = new Map<string, Appearance[]>();
  for (const appearance of appearances) {
    const year = appearance.episode.date?.slice(0, 4) ?? "?";
    years.set(year, [...(years.get(year) ?? []), appearance]);
  }
  return [...years.entries()];
}

export function PersonPage({ slug }: { slug: string }) {
  const record = usePerson(slug);
  if (record === undefined) {
    return <p className="page dim">wczytywanie…</p>;
  }
  if (record === null) {
    return (
      <div className="page">
        <ChlopaNieMa title="Takiego chłopa nie ma.">
          <p>
            Nie mamy tej osoby w <Link href={paths.people()}>indeksie ludzi</Link>.
          </p>
        </ChlopaNieMa>
      </div>
    );
  }
  const { person, appearances } = record;
  const shownAll = appearances.length === person.episodeCount;
  return (
    <div className="page page-narrow">
      <p className="crumbs">
        <Link href={paths.people()}>Ludzie</Link>
      </p>
      <h1>{person.name}</h1>
      <p className="lead">
        {ROLE_LABELS[person.role]}, {episodesLabel(person.episodeCount)}, od {formatDate(person.firstDate)} do {formatDate(person.lastDate)}.
      </p>
      {person.description && <p>{person.description}</p>}
      <p>
        <Link href={paths.search(person.name)}>Szukaj momentów z tą osobą</Link>
      </p>
      {!shownAll && <p className="dim">Pokazujemy pierwszy odcinek i ostatnie {appearances.length - 1}.</p>}
      {groupByYear(appearances).map(([year, items]) => (
        <section key={year} className="year-group">
          <h3>{year}</h3>
          <ul className="episode-rows episode-rows-compact">
            {items.map((appearance) => (
              <li key={appearance.episode.videoId}>
                <Link href={paths.episode(appearance.episode.videoId, appearance.startSeconds)}>
                  <Thumb
                    videoId={appearance.episode.videoId}
                    title={appearance.episode.title}
                    badge={appearance.startSeconds === null ? undefined : formatTimestamp(appearance.startSeconds)}
                  />
                  <span>
                    <span className="row-title">{appearance.episode.title}</span>
                    <span className="row-meta">{formatDate(appearance.episode.date)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
