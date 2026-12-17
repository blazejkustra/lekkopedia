import { useFaq } from "../data/content.ts";
import type { FaqEntry } from "../data/types.ts";
import { Link, paths } from "../lib/router.tsx";

const SHORT_LINK = /^https:\/\/youtu\.be\/([\w-]+)(?:\?t=(\d+))?$/;
const WATCH_LINK = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]+)(?:&t=(\d+)s?)?$/;

function internalHref(url: string) {
  const moment = url.match(SHORT_LINK) ?? url.match(WATCH_LINK);
  if (moment) {
    return paths.episode(moment[1], moment[2] === undefined ? null : Number(moment[2]));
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
            <p className="faq-answer">{entry.answer}</p>
            <Sources entry={entry} />
          </details>
        ))}
      </div>
    </div>
  );
}
