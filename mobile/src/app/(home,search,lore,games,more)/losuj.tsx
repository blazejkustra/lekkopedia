import * as Haptics from "expo-haptics";
import { Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { RandomReel, prefetchFrames } from "@/components/games/RandomReel";
import { RandomResult } from "@/components/games/RandomResult";
import { Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { useEpisode, type Topic } from "@/data/archive";
import { useGamePool } from "@/data/content";
import type { GameEpisode } from "@/data/types";
import { formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { newSeed, pick, seededRandom, shuffled } from "@/lib/random";
import { gutter, useColors } from "@/theme";

const INTROS = [
  "Prosto z archiwum, bez kontekstu.",
  "Pani Kasia wylosowała ten moment.",
  "Grupa na Facebooku na dziś: ten fragment.",
  "Nikt nie pamięta, że to padło. Do teraz.",
  "Jeden rabin powie, że to dobry wybór.",
];

const REEL_FRAMES = 9;

function reelFrames(pool: GameEpisode[], winner: GameEpisode, seed: number) {
  const others = shuffled(pool, seededRandom(seed + 2)).filter((episode) => episode.videoId !== winner.videoId);
  return [...others.slice(0, REEL_FRAMES - 1), winner];
}

function SpinButton({ spinning, onPress }: { spinning: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={spinning}
      accessibilityRole="button"
      accessibilityLabel="Kręć"
      accessibilityState={{ disabled: spinning }}
      style={({ pressed }) => [
        styles.spin,
        { backgroundColor: colors.accent, opacity: spinning ? 0.6 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <SymbolView name={{ ios: "dice.fill", android: "casino" }} size={22} tintColor={colors.accentInk} />
      <Text weight="bold" size={20} style={{ color: colors.accentInk, lineHeight: 26 }}>
        Kręć
      </Text>
    </Pressable>
  );
}

function useStageHeight() {
  const { width } = useWindowDimensions();
  return Math.round(((width - gutter * 2) * 9) / 16);
}

export default function RandomMoment() {
  const pool = useGamePool();
  const nav = useNav();
  const stageHeight = useStageHeight();
  const [seed, setSeed] = useState(newSeed);
  const [frames, setFrames] = useState<GameEpisode[] | null>(null);
  const winner = useMemo(() => (pool ? pick(pool, seededRandom(seed)) : null), [pool, seed]);
  const data = useEpisode(winner?.videoId ?? null);
  const topic = useMemo(() => (data && data.topics.length > 0 ? pick(data.topics, seededRandom(seed)) : null), [data, seed]);
  const spinning = frames !== null;

  const spin = () => {
    if (!pool) {
      return;
    }
    const next = newSeed();
    const nextFrames = reelFrames(pool, pick(pool, seededRandom(next)), next);
    prefetchFrames(nextFrames);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSeed(next);
    setFrames(nextFrames);
  };

  const land = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setFrames(null);
  }, []);

  return (
    <Screen>
      <Stack.Screen options={{ title: "Losuj moment", headerLargeTitle: true }} />
      <Text size={17} tone="soft" style={styles.lead}>
        Jeden temat z jednego z {pool ? pool.length : 2825} odcinków. Klikasz i oglądasz od tej minuty.
      </Text>
      <SpinButton spinning={spinning} onPress={spin} />
      <View style={styles.stage}>
        {frames ? (
          <RandomReel frames={frames} height={stageHeight} onDone={land} />
        ) : winner ? (
          <Pressable
            onPress={() => nav.episode(winner.videoId, topic?.startSeconds)}
            accessibilityRole="link"
            accessibilityLabel={winner.title}
          >
            <Thumb
              videoId={winner.videoId}
              title={winner.title}
              large
              badge={topic ? formatTimestamp(topic.startSeconds) : undefined}
              style={[styles.stageThumb, { height: stageHeight }]}
            />
          </Pressable>
        ) : (
          <View style={{ height: stageHeight }} />
        )}
      </View>
      {!spinning && <MomentBody data={data} topic={topic} seed={seed} />}
    </Screen>
  );
}

type MomentBodyProps = {
  data: ReturnType<typeof useEpisode>;
  topic: Topic | null;
  seed: number;
};

function MomentBody({ data, topic, seed }: MomentBodyProps) {
  if (data === undefined) {
    return <Loading label="losuję…" />;
  }
  if (!data || !topic) {
    return (
      <Text tone="dim" style={styles.empty}>
        Ten odcinek nie ma spisu treści. Losuj jeszcze raz.
      </Text>
    );
  }
  return <RandomResult key={`${data.episode.videoId}-${topic._id}`} episode={data.episode} topic={topic} intro={pick(INTROS, seededRandom(seed + 1))} />;
}

const styles = StyleSheet.create({
  lead: { paddingTop: 4 },
  spin: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    borderCurve: "continuous",
    paddingVertical: 16,
    marginTop: 16,
  },
  stage: { marginTop: 16 },
  stageThumb: { aspectRatio: undefined, borderRadius: 12 },
  empty: { paddingTop: 16 },
});
