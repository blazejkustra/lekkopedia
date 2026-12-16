import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useGamePool, usePhrasesTop } from "@/data/content";
import type { GameEpisode, PhraseStat } from "@/data/types";
import { countLabel, formatNumber } from "@/lib/format";
import { paths, useNav } from "@/lib/nav";
import { newSeed, seededRandom, shuffled } from "@/lib/random";
import { useColors } from "@/theme";
import { Sticker } from "./Sticker";
import { Text } from "./Text";
import { Thumb } from "./Thumb";

const POPULAR_COUNT = 300;
const VIEWS_RATIO = 2;

function popular(pool: GameEpisode[]) {
  return [...pool].sort((a, b) => b.viewCount - a.viewCount).slice(0, POPULAR_COUNT);
}

export function viewsLabel(count: number) {
  if (count >= 1_000_000) {
    return `około ${formatNumber(Math.round(count / 100_000) / 10)} mln`;
  }
  return `około ${formatNumber(Math.round(count / 1000))} tys.`;
}

function isClearlyDifferent(a: GameEpisode, b: GameEpisode) {
  return Math.max(a.viewCount, b.viewCount) >= VIEWS_RATIO * Math.min(a.viewCount, b.viewCount);
}

function pickPair(candidates: GameEpisode[]) {
  const [first, ...rest] = candidates;
  const second = rest.find((episode) => isClearlyDifferent(first, episode)) ?? rest[0];
  return first && second ? [first, second] : null;
}

function useTeaserEpisodes(seed: number) {
  const pool = useGamePool();
  return useMemo(() => {
    if (!pool) {
      return null;
    }
    const candidates = shuffled(popular(pool), seededRandom(seed));
    return { stack: candidates.slice(0, 3), pair: pickPair(candidates.slice(3)) };
  }, [pool, seed]);
}

function Teaser({ onPress, children, style }: { onPress: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.teaser, { backgroundColor: colors.panel, borderColor: colors.line, opacity: pressed ? 0.75 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

function Cta({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.cta, { backgroundColor: colors.accent }]}>
      <Text weight="semibold" size={14} style={{ color: colors.accentInk, lineHeight: 18 }}>
        {label}
      </Text>
    </View>
  );
}

function RandomTeaser({ stack }: { stack: GameEpisode[] }) {
  const nav = useNav();
  return (
    <Teaser onPress={() => nav.push(paths.random())}>
      <View style={styles.teaserText}>
        <Text weight="bold" size={18}>
          Losuj moment
        </Text>
        <Text size={14} tone="soft">
          Jedna przypadkowa minuta z archiwum. Kręć, aż trafi się perełka.
        </Text>
        <Cta label="Kręć" />
      </View>
      <View style={styles.stack}>
        {stack.map((episode, index) => (
          <Thumb
            key={episode.videoId}
            videoId={episode.videoId}
            width={110}
            style={[styles.stackCard, { transform: [{ rotate: `${(index - 1) * 7}deg` }, { translateX: (index - 1) * 14 }], zIndex: index }]}
          />
        ))}
        <Sticker name="zachwyt" height={84} tilt={8} style={styles.stackSticker} />
      </View>
    </Teaser>
  );
}

function HigherLowerTeaser({ pair }: { pair: GameEpisode[] }) {
  const nav = useNav();
  const colors = useColors();
  const [known, hidden] = pair;
  return (
    <Teaser onPress={() => nav.push(paths.higherLower())} style={styles.column}>
      <Text weight="bold" size={18}>
        Wyżej czy niżej
      </Text>
      <Text size={14} tone="soft">
        Który odcinek obejrzało więcej osób?
      </Text>
      <View style={styles.versus}>
        <View style={styles.versusSide}>
          <Thumb videoId={known.videoId} title={known.title} />
          <Text mono size={12} tone="dim">
            {viewsLabel(known.viewCount)}
          </Text>
        </View>
        <View style={[styles.versusBadge, { backgroundColor: colors.accent }]}>
          <Text weight="bold" size={13} style={{ color: colors.accentInk }}>
            vs
          </Text>
        </View>
        <View style={styles.versusSide}>
          <Thumb videoId={hidden.videoId} title={hidden.title} badge="?" />
          <Text mono size={12} tone="dim">
            ? wyświetleń
          </Text>
        </View>
      </View>
      <Cta label="Zgaduj" />
    </Teaser>
  );
}

function QuizTeaser() {
  const nav = useNav();
  return (
    <Teaser onPress={() => nav.push(paths.quiz())}>
      <Sticker name="podejrzliwy" height={130} tilt={-6} style={styles.quizSticker} />
      <View style={styles.teaserText}>
        <Text weight="bold" size={18}>
          Jesteś prawdziwym fanem LS?
        </Text>
        <Text size={13} tone="dim" style={styles.aside}>
          Pani Kasia zdałaby za pierwszym razem.
        </Text>
        <Text size={14} tone="soft">
          Dziesięć pytań, łatwych albo trudnych.
        </Text>
        <Cta label="Sprawdź się" />
      </View>
    </Teaser>
  );
}

function CounterTeaser({ phrase }: { phrase: PhraseStat }) {
  const nav = useNav();
  const colors = useColors();
  const max = Math.max(1, ...phrase.byYear.map((item) => item.count));
  return (
    <Teaser onPress={() => nav.push(paths.counter(phrase.phrase))}>
      <View style={styles.teaserText}>
        <Text weight="bold" size={18}>
          Ile razy padło
        </Text>
        <Text size={14} tone="soft">
          „{phrase.phrase}” padło{" "}
          <Text weight="bold" size={20} tone="accent">
            {countLabel(phrase.count, "raz", "razy", "razy")}
          </Text>
        </Text>
        <Cta label="Policz swoją frazę" />
      </View>
      <View style={styles.bars}>
        {phrase.byYear.map((item) => (
          <View key={item.year} style={[styles.bar, { height: `${(item.count / max) * 100}%`, backgroundColor: colors.accent }]} />
        ))}
        <Sticker name="przewraca-oczami" height={70} tilt={10} style={styles.counterSticker} />
      </View>
    </Teaser>
  );
}

export function GameTeasers({ seed }: { seed: number }) {
  const episodes = useTeaserEpisodes(seed);
  const phrases = usePhrasesTop();
  const topPhrase = phrases ? [...phrases].sort((a, b) => b.count - a.count)[0] : undefined;
  return (
    <View style={styles.list}>
      {episodes && <RandomTeaser stack={episodes.stack} />}
      {episodes?.pair && <HigherLowerTeaser pair={episodes.pair} />}
      <QuizTeaser />
      {topPhrase && <CounterTeaser phrase={topPhrase} />}
    </View>
  );
}

export function useTeaserSeed() {
  const [seed, setSeed] = useState(newSeed);
  return { seed, reseed: () => setSeed(newSeed()) };
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  teaser: {
    borderRadius: 16,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    flexDirection: "row",
    gap: 12,
    overflow: "hidden",
  },
  column: { flexDirection: "column", gap: 6 },
  teaserText: { flex: 1, gap: 6 },
  cta: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginTop: 6 },
  stack: { width: 130, alignItems: "center", justifyContent: "center" },
  stackCard: { position: "absolute", top: 8 },
  stackSticker: { position: "absolute", right: -18, bottom: -22 },
  versus: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 6 },
  versusSide: { flex: 1, gap: 4 },
  versusBadge: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", marginBottom: 18 },
  quizSticker: { marginLeft: -6, marginBottom: -16, alignSelf: "flex-end" },
  aside: { fontStyle: "italic" },
  bars: { width: 96, flexDirection: "row", alignItems: "flex-end", gap: 2, height: 90, alignSelf: "center" },
  bar: { flex: 1, borderRadius: 2, minHeight: 2 },
  counterSticker: { position: "absolute", right: -22, top: -26 },
});
