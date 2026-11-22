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

function Source({ url, title }: { url: string; title: string }) {
  const href = internalHref(url);
  if (href) {
    return <Link href={href}>{title}</Link>;
  }
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {title}
    </a>
  );
}

function Sources({ entry }: { entry: FaqEntry }) {
  const sources = [{ url: entry.sourceUrl, title: entry.sourceTitle }, ...(entry.moreSources ?? [])];
  return (
    <p className="row-meta">
      {sources.length > 1 ? "Źródła: " : "Źródło: "}
      {sources.map((source, index) => (
        <span key={source.url}>
          {index > 0 && ", "}
          <Source url={source.url} title={source.title} />
        </span>
      ))}
    </p>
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
            <Sources entry={entry} />
          </details>
        ))}
      </div>
    </div>
  );
}
