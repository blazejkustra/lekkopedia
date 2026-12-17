import { useEffect, useMemo, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { RankedCount } from "../components/RankedCount.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { YearChart } from "../components/YearChart.tsx";
import { useDebounced } from "../data/archive.ts";
import { usePhraseCount, usePhrasesTop } from "../data/content.ts";
import type { PhraseStat } from "../data/types.ts";
import { foldForSearch } from "../lib/excerpt.ts";
import { countLabel, episodesLabel, inEpisodesLabel } from "../lib/format.ts";
import { Link, navigate, paths } from "../lib/router.tsx";

const FIRST_YEAR = 2011;

function timesLabel(count: number) {
  return countLabel(count, "raz", "razy", "razy");
}

function yearCounts(byYear: PhraseStat["byYear"]) {
  return new Map(byYear.map((item) => [item.year, item.count]));
}

function firstYearSaid(byYear: PhraseStat["byYear"]) {
  const years = byYear.filter((item) => item.count > 0).map((item) => item.year);
  return years.length > 0 ? Math.min(...years) : FIRST_YEAR;
}

function Sparkline({ byYear }: { byYear: PhraseStat["byYear"] }) {
  const max = Math.max(1, ...byYear.map((item) => item.count));
  const counts = yearCounts(byYear);
  const years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
  return (
    <span className="sparkline" aria-hidden="true">
      {years.map((year) => (
        <span key={year} style={{ height: `${((counts.get(year) ?? 0) / max) * 100}%` }} title={`${year}: ${counts.get(year) ?? 0}`} />
      ))}
    </span>
  );
}

function samePhrase(a: string, b: string) {
  return foldForSearch(a.trim()) === foldForSearch(b.trim());
}

function CountResult({ phrase, top }: { phrase: string; top: PhraseStat[] | undefined }) {
  const result = usePhraseCount(phrase);
  const known = top?.find((item) => samePhrase(item.phrase, phrase));
  if (!result) {
    return <p className="dim count-result">liczę…</p>;
  }
  if (result.segmentCount === 0) {
    return (
      <ChlopaNieMa title="Nie padło. Chłopa nie ma.">
        <p>W transkrypcjach nie ma „{phrase}”. Napisy są automatyczne, więc spróbuj krótszej wersji.</p>
      </ChlopaNieMa>
    );
  }
  return (
    <section className="count-result" aria-label="Wynik">
      <p className="count-total">
        {result.capped && <span className="count-floor">co najmniej</span>}
        <span className="display">{timesLabel(result.segmentCount)}</span>
      </p>
      <p className="count-phrase">
        „{result.phrase}” {inEpisodesLabel(result.episodeCount)}. <Link href={paths.search(phrase)}>Zobacz momenty</Link>
      </p>
      {known ? (
        <YearChart counts={yearCounts(known.byYear)} from={firstYearSaid(known.byYear)} label="Ile razy padło w kolejnych latach" />
      ) : (
        <p className="meta">Rozkład na lata mamy dla 30 najczęstszych fraz z listy niżej.</p>
      )}
    </section>
  );
}

function PhraseRow({ item, selected, onPick }: { item: PhraseStat; selected: boolean; onPick: (phrase: string) => void }) {
  return (
    <li>
      <button type="button" className="phrase-row" aria-pressed={selected} onClick={() => onPick(item.phrase)}>
        <span className="row-title">
          <span className={selected ? "phrase-name caption" : "phrase-name"}>{selected ? item.phrase : `„${item.phrase}”`}</span>
        </span>
        <RankedCount count={item.count} label={timesLabel(item.count)} />
        <span className="row-meta">{episodesLabel(item.episodeCount)}</span>
        <Sparkline byYear={item.byYear} />
      </button>
    </li>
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
  const sorted = useMemo(() => [...(top ?? [])].sort((a, b) => b.count - a.count), [top]);
  useUrlSync(debounced);
  return (
    <div className="page page-narrow">
      <h1>Ile razy padło…</h1>
      <p className="lead">Wpisz frazę, policzymy ją w transkrypcjach wszystkich odcinków.</p>
      <SearchBox value={phrase} onChange={setPhrase} placeholder="na przykład: okej" label="Fraza do policzenia" submitLabel="Policz" />
      {debounced.trim().length >= 2 && <CountResult phrase={debounced.trim()} top={top} />}
      <section className="phrase-section" aria-labelledby="phrase-top-title">
        <h2 id="phrase-top-title">Najczęstsze</h2>
        <ol className="rows">
          {sorted.map((item) => (
            <PhraseRow key={item.slug} item={item} selected={samePhrase(item.phrase, debounced)} onPick={setPhrase} />
          ))}
        </ol>
      </section>
    </div>
  );
}
