import { useEffect, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { useDebounced } from "../data/archive.ts";
import { usePhraseCount, usePhrasesTop } from "../data/content.ts";
import type { PhraseStat } from "../data/types.ts";
import { countLabel, episodesLabel, formatNumber, inEpisodesLabel } from "../lib/format.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

function timesLabel(count: number) {
  return countLabel(count, "raz", "razy", "razy");
}

function Sparkline({ byYear }: { byYear: PhraseStat["byYear"] }) {
  const max = Math.max(1, ...byYear.map((item) => item.count));
  const counts = new Map(byYear.map((item) => [item.year, item.count]));
  const years = Array.from({ length: new Date().getFullYear() - 2010 }, (_, index) => 2011 + index);
  return (
    <span className="sparkline" aria-hidden="true">
      {years.map((year) => (
        <span key={year} style={{ height: `${((counts.get(year) ?? 0) / max) * 100}%` }} title={`${year}: ${counts.get(year) ?? 0}`} />
      ))}
    </span>
  );
}

function YearChart({ byYear }: { byYear: PhraseStat["byYear"] }) {
  const max = Math.max(1, ...byYear.map((item) => item.count));
  const counts = new Map(byYear.map((item) => [item.year, item.count]));
  const years = Array.from({ length: new Date().getFullYear() - 2010 }, (_, index) => 2011 + index);
  return (
    <div className="phrase-years" role="img" aria-label="Ile razy padło w kolejnych latach">
      {years.map((year) => (
        <span key={year} className="phrase-year" title={`${year}: ${counts.get(year) ?? 0}`}>
          <small>{counts.get(year) || ""}</small>
          <span style={{ height: `${((counts.get(year) ?? 0) / max) * 100}%` }} />
          <strong>{String(year).slice(2)}</strong>
        </span>
      ))}
    </div>
  );
}

function foldPhrase(value: string) {
  return value.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function CountResult({ phrase, top }: { phrase: string; top: PhraseStat[] | undefined }) {
  const result = usePhraseCount(phrase);
  const known = top?.find((item) => foldPhrase(item.phrase) === foldPhrase(phrase));
  if (!result) {
    return <p className="dim">liczę…</p>;
  }
  if (result.segmentCount === 0) {
    return (
      <ChlopaNieMa title="Nie padło. Chłopa nie ma.">
        <p>W transkrypcjach nie ma „{phrase}”. Napisy są automatyczne, więc spróbuj krótszej wersji.</p>
      </ChlopaNieMa>
    );
  }
  return (
    <div className="count-result">
      <p className="count-big">
        {result.capped && <span>co najmniej </span>}
        {timesLabel(result.segmentCount)}
      </p>
      <p>
        „{result.phrase}” {inEpisodesLabel(result.episodeCount)}. <Link href={paths.search(phrase)}>Zobacz momenty</Link>
      </p>
      {known ? <YearChart byYear={known.byYear} /> : <p className="row-meta">Rozkład na lata mamy dla 30 najczęstszych fraz z listy niżej.</p>}
    </div>
  );
}

function useUrlSync(phrase: string) {
  useEffect(() => {
    const target = paths.counter(phrase.trim());
    if (`${window.location.pathname}${window.location.search}` !== target) {
      navigate(target, { replace: true });
    }
  }, [phrase]);
}

export function PhraseCounter({ initialPhrase }: { initialPhrase: string }) {
  const [phrase, setPhrase] = useState(initialPhrase);
  const debounced = useDebounced(phrase, 300);
  const top = usePhrasesTop();
  useUrlSync(debounced);
  return (
    <div className="page page-narrow">
      <h1>Ile razy padło…</h1>
      <p className="lead">Wpisz frazę, policzymy ją w transkrypcjach wszystkich odcinków.</p>
      <SearchBox value={phrase} onChange={setPhrase} placeholder="na przykład: okej" />
      {debounced.trim().length >= 2 && <CountResult phrase={debounced.trim()} top={top} />}
      <h2 className="label">Najczęstsze</h2>
      <ol className="phrase-list">
        {[...(top ?? [])].sort((a, b) => b.count - a.count).map((item) => (
          <li key={item.slug}>
            <button type="button" onClick={() => setPhrase(item.phrase)}>
              <span className="row-title">„{item.phrase}”</span>
              <span className="phrase-count">{formatNumber(item.count)}</span>
              <span className="row-meta">{episodesLabel(item.episodeCount)}</span>
              <Sparkline byYear={item.byYear} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
