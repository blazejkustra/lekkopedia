import { useMemo } from "react";
import { useQuoteSample } from "../data/content.ts";
import { querySeed } from "../lib/random.ts";
import { Link, paths } from "../lib/router.tsx";

const QUOTE_COUNT = 24;

function daySeed() {
  const today = new Date();
  return today.getFullYear() * 10_000 + (today.getMonth() + 1) * 100 + today.getDate();
}

export function Ticker() {
  const seed = useMemo(() => querySeed(daySeed()), []);
  const quotes = useQuoteSample(QUOTE_COUNT, seed, true);
  if (!quotes || quotes.length === 0) {
    return <div className="ticker ticker-empty" aria-hidden="true" />;
  }
  const loop = [...quotes, ...quotes];
  return (
    <div className="ticker" aria-label="Cytaty z odcinków">
      <div className="ticker-track">
        {loop.map((quote, index) => (
          <Link
            key={`${quote._id}-${index}`}
            href={paths.episode(quote.episode.videoId, quote.startSeconds)}
            aria-hidden={index >= quotes.length}
            tabIndex={index >= quotes.length ? -1 : undefined}
            title={quote.episode.title}
          >
            „{quote.text}”
          </Link>
        ))}
      </div>
    </div>
  );
}
