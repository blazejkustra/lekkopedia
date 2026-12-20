import { Image } from "expo-image";
import { useIsFocused } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { useEpisode } from "@/data/archive";
import { useNextEpisodeEstimate, useQuoteSample } from "@/data/content";
import type { EpisodeRef, Quote } from "@/data/types";
import { formatLongDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { thumbUrl } from "@/lib/site";
import { gutter, type, useColors } from "@/theme";

const ROTATE_MS = 8000;
const QUOTE_COUNT = 24;
const MIN_QUOTE_SECONDS = 20;
const MAX_CAPTION_CHARS = 72;
const CAPTION_LINES = 2;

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

function useRotation(length: number, paused: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused || length < 2) {
      return;
    }
    const timer = setInterval(() => setIndex((current) => (current + 1) % length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [paused, length]);
  return length > 0 ? index % length : 0;
}

function usePrefetchSlide(quote: Quote | undefined) {
  const videoId = quote?.episode.videoId ?? null;
  useEpisode(videoId);
  useEffect(() => {
    if (videoId) {
      Image.prefetch(thumbUrl(videoId, 640));
    }
  }, [videoId]);
}

function progressShare(seconds: number, duration: number) {
  return Math.min(1, Math.max(0, seconds / duration));
}

function FrameStrip({ seconds, duration }: { seconds: number; duration: number | null }) {
  const colors = useColors();
  const time = formatTimestamp(seconds);
  const known = duration !== null && duration > 0;
  return (
    <View style={[styles.strip, { backgroundColor: colors.caption }]}>
      {known && (
        <View style={styles.track}>
          <View style={[styles.progress, { width: `${progressShare(seconds, duration) * 100}%`, backgroundColor: colors.yellow }]}>
            <View style={[styles.scrubber, { backgroundColor: colors.yellow }]} />
          </View>
        </View>
      )}
      <View style={styles.controls}>
        <SymbolView name={{ ios: "play.fill", android: "play_arrow" }} size={14} tintColor={colors.captionInk} />
        <Text variant="meta" tabular style={{ color: colors.captionInk }}>
          {known ? `${time} / ${formatTimestamp(duration)}` : time}
        </Text>
      </View>
    </View>
  );
}

function FrameSource({ quote }: { quote: Quote }) {
  const nav = useNav();
  const { videoId, title, date } = quote.episode;
  return (
    <Text variant="meta" tone="ink2" style={styles.source}>
      Z odcinka{" "}
      <Text underline onPress={() => nav.episode(videoId)} accessibilityRole="link">
        {title.trim()}
      </Text>
      {date ? `, ${formatLongDate(date)}.` : "."}
    </Text>
  );
}

function Frame({ quote }: { quote: Quote }) {
  const colors = useColors();
  const nav = useNav();
  const data = useEpisode(quote.episode.videoId);
  const duration = data?.episode.durationSeconds ?? null;
  const { videoId, title } = quote.episode;
  return (
    <Pressable
      onPress={() => nav.episode(videoId, quote.startSeconds)}
      accessibilityRole="link"
      accessibilityLabel={`Otwórz odcinek w chwili ${formatTimestamp(quote.startSeconds)}`}
      accessibilityHint={quote.text}
      style={{ backgroundColor: colors.caption }}
    >
      <Thumb videoId={videoId} title={title} large fade={false} />
      <View style={styles.band}>
        <Text variant="h3" weight="bold" style={[styles.quote, { color: colors.captionInk }]} numberOfLines={CAPTION_LINES + 1}>
          {quote.text}
        </Text>
      </View>
      <FrameStrip seconds={quote.startSeconds} duration={duration} />
    </Pressable>
  );
}

export function HomeFrame({ seed }: { seed: number }) {
  const colors = useColors();
  const sample = useQuoteSample(QUOTE_COUNT, seed, true);
  const latest = useLatestQuote(seed);
  const quotes = useMemo(() => (sample && latest !== undefined ? latestFirst(latest, captionable(sample)) : []), [sample, latest]);
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const index = useRotation(quotes.length, !focused || reduceMotion);
  const quote = quotes[index];
  usePrefetchSlide(quotes.length > 1 ? quotes[(index + 1) % quotes.length] : undefined);
  if (!quote) {
    return (
      <View style={[styles.frame, styles.placeholder]} accessibilityElementsHidden>
        <View style={[styles.placeholderImage, { backgroundColor: colors.surface }]} />
        <View style={[styles.band, { backgroundColor: colors.surface }]} />
        <View style={[styles.strip, { backgroundColor: colors.surface }]} />
      </View>
    );
  }
  return (
    <View style={styles.frame}>
      <Frame quote={quote} />
      <FrameSource quote={quote} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { marginHorizontal: -gutter },
  placeholder: { gap: 2, paddingBottom: 28 },
  placeholderImage: { aspectRatio: 16 / 9 },
  band: { minHeight: CAPTION_LINES * type.h3.lineHeight + 20, justifyContent: "center", paddingTop: 12, paddingBottom: 8, paddingHorizontal: 16 },
  quote: { textAlign: "center" },
  strip: { height: 48 },
  track: { position: "absolute", top: 6, left: 12, right: 12, height: 4, backgroundColor: "rgba(255,255,255,0.35)" },
  progress: { height: 4 },
  scrubber: { position: "absolute", top: -4, right: -2, width: 4, height: 12 },
  controls: { position: "absolute", left: 12, bottom: 0, height: 34, flexDirection: "row", alignItems: "center", gap: 8 },
  source: { marginTop: 8, paddingHorizontal: gutter },
});
