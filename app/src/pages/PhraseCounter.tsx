import { useEffect, useState } from "react";
import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { SearchBox } from "../components/SearchBox.tsx";
import { useDebounced } from "../data/archive.ts";
import { usePhraseCount, usePhrasesTop } from "../data/planned.ts";
import type { PhraseStat } from "../data/types.ts";
import { countLabel, episodesLabel, formatNumber } from "../lib/format.ts";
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

function CountResult({ phrase }: { phrase: string }) {
  const result = usePhraseCount(phrase);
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
        „{result.phrase}” w {episodesLabel(result.episodeCount)}. <Link href={paths.search(phrase)}>Zobacz momenty</Link>
      </p>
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
      {debounced.trim().length >= 2 && <CountResult phrase={debounced.trim()} />}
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
