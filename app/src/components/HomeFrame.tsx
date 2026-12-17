import { useEffect, useMemo, useState, type FocusEvent } from "react";
import { useEpisode } from "../data/archive.ts";
import { useNextEpisodeEstimate, useQuoteSample } from "../data/content.ts";
import type { EpisodeRef, Quote } from "../data/types.ts";
import { formatLongDate, formatTimestamp } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";
import { Thumb } from "./Thumb.tsx";

const ROTATE_MS = 8000;
const QUOTE_COUNT = 24;
const MIN_QUOTE_SECONDS = 20;
const MAX_CAPTION_CHARS = 72;
const FRAME_SIZES = "(min-width: 960px) 736px, 100vw";

type SpokenLine = { startSeconds: number; text: string };

function fitsFrame(line: SpokenLine) {
  return line.startSeconds >= MIN_QUOTE_SECONDS && line.text.length <= MAX_CAPTION_CHARS;
}

function captionable(quotes: Quote[]) {
  const short = quotes.filter(fitsFrame);
  return short.length > 0 ? short : quotes;
}

function useLatestQuote(seed: number) {
  const estimate = useNextEpisodeEstimate();
  const latest = estimate?.latest ?? null;
  const data = useEpisode(latest?.videoId ?? null);
  return useMemo(() => {
    if (estimate === undefined || (latest && data === undefined)) {
      return undefined;
    }
    const lines = data?.episode.quotes.filter(fitsFrame) ?? [];
    if (!latest || lines.length === 0) {
      return null;
    }
    const line = lines[Math.floor(seed * lines.length)];
    const episode: EpisodeRef = { videoId: latest.videoId, title: latest.title, number: latest.number, date: latest.date };
    return { _id: `${latest.videoId}-${line.startSeconds}`, text: line.text, startSeconds: line.startSeconds, episode };
  }, [estimate, latest, data, seed]);
}

function latestFirst(latest: Quote | null, sample: Quote[]) {
  if (!latest) {
    return sample;
  }
  const rest = sample.filter((quote) => quote.episode.videoId !== latest.episode.videoId || quote.startSeconds !== latest.startSeconds);
  return [latest, ...rest];
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useRotation(length: number, paused: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused || length < 2 || prefersReducedMotion()) {
      return;
    }
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setIndex((current) => (current + 1) % length);
      }
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, length]);
  return length > 0 ? index % length : 0;
}

function usePauseOnAttention() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const handlers = {
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        setFocused(false);
      }
    },
  };
  return { paused: hovered || focused, handlers };
}

function useDuration(videoId: string | null) {
  const data = useEpisode(videoId);
  return data?.episode.durationSeconds ?? null;
}

function usePrefetchSlide(quote: Quote | undefined) {
  const videoId = quote?.episode.videoId ?? null;
  useEpisode(videoId);
  useEffect(() => {
    if (videoId) {
      new Image().src = `/thumbs/${videoId}-640.webp`;
    }
  }, [videoId]);
}

function progressPercent(seconds: number, duration: number) {
  return Math.min(100, Math.max(0, (seconds / duration) * 100));
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
    </svg>
  );
}

function FrameStrip({ seconds, duration }: { seconds: number; duration: number | null }) {
  const time = formatTimestamp(seconds);
  const known = duration !== null && duration > 0;
  return (
    <span className="frame-strip">
      {known && (
        <span className="frame-bar">
          <span className="frame-progress" style={{ width: `${progressPercent(seconds, duration)}%` }} />
        </span>
      )}
      <span className="frame-controls">
        <PlayIcon />
        <span className="tabular">{known ? `${time} / ${formatTimestamp(duration)}` : time}</span>
      </span>
    </span>
  );
}

function Frame({ quote, duration }: { quote: Quote; duration: number | null }) {
  const { videoId, title } = quote.episode;
  return (
    <Link
      className="frame-link"
      href={paths.episode(videoId, quote.startSeconds)}
      aria-label={`Otwórz odcinek w chwili ${formatTimestamp(quote.startSeconds)}`}
      aria-describedby="home-frame-quote"
    >
      <span className="frame-image">
        <Thumb videoId={videoId} title={title} sizes={FRAME_SIZES} eager />
      </span>
      <span className="frame-caption" id="home-frame-quote">
        <span className="caption">{quote.text}</span>
      </span>
      <FrameStrip seconds={quote.startSeconds} duration={duration} />
    </Link>
  );
}

function FrameSource({ quote }: { quote: Quote }) {
  const { videoId, title, date } = quote.episode;
  return (
    <figcaption className="frame-source meta">
      Z odcinka <Link href={paths.episode(videoId)}>{title.trim()}</Link>
      {date ? `, ${formatLongDate(date)}.` : "."}
    </figcaption>
  );
}

function FramePlaceholder() {
  return (
    <figure className="home-frame" aria-hidden="true">
      <span className="frame-image" />
      <span className="frame-caption" />
      <span className="frame-strip" />
      <span className="frame-source meta">&nbsp;</span>
    </figure>
  );
}

export function HomeFrame() {
  const [seed] = useState(Math.random);
  const sample = useQuoteSample(QUOTE_COUNT, seed, true);
  const latest = useLatestQuote(seed);
  const quotes = useMemo(() => (sample && latest !== undefined ? latestFirst(latest, captionable(sample)) : []), [sample, latest]);
  const { paused, handlers } = usePauseOnAttention();
  const index = useRotation(quotes.length, paused);
  const quote = quotes[index];
  const duration = useDuration(quote?.episode.videoId ?? null);
  usePrefetchSlide(quotes.length > 1 ? quotes[(index + 1) % quotes.length] : undefined);
  if (!quote) {
    return <FramePlaceholder />;
  }
  return (
    <figure className="home-frame" {...handlers}>
      <Frame quote={quote} duration={duration} />
      <FrameSource quote={quote} />
    </figure>
  );
}
