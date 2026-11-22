import { useFaq } from "../data/planned.ts";
import type { FaqEntry } from "../data/types.ts";
import { Link, paths } from "../lib/router.tsx";

const YOUTUBE_MOMENT = /^https:\/\/youtu\.be\/([\w-]+)\?t=(\d+)$/;

function internalHref(url: string) {
  const moment = url.match(YOUTUBE_MOMENT);
  if (moment) {
    return paths.episode(moment[1], Number(moment[2]));
  }
  return url.startsWith("/") ? url : null;
}

function Source({ entry }: { entry: FaqEntry }) {
  const href = internalHref(entry.sourceUrl);
  if (href) {
    return <Link href={href}>{entry.sourceTitle}</Link>;
  }
  return (
    <a href={entry.sourceUrl} target="_blank" rel="noreferrer">
      {entry.sourceTitle}
    </a>
  );
}

export function Faq() {
  const entries = useFaq() ?? [];
  return (
    <div className="page page-narrow">
      <h1>Co ludzie googlują</h1>
      <p className="lead">Najczęstsze pytania o Lekko Stronniczego. Każda odpowiedź ma źródło, zwykle konkretny moment w odcinku.</p>
      <div className="faq">
        {entries.map((entry, index) => (
          <details key={entry.question} open={index === 0}>
            <summary>{entry.question}</summary>
            <p>{entry.answer}</p>
            <p className="row-meta">
              Źródło: <Source entry={entry} />
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
