import * as Haptics from "expo-haptics";
import { Stack } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Button } from "@/components/Button";
import { RandomReel, prefetchFrames } from "@/components/games/RandomReel";
import { RandomResult } from "@/components/games/RandomResult";
import { Lead, Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { useEpisode, type Topic } from "@/data/archive";
import { useGamePool } from "@/data/content";
import type { GameEpisode } from "@/data/types";
import { formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { newSeed, pick, seededRandom, shuffled } from "@/lib/random";
import { gutter } from "@/theme";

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
    <Screen testID="random-screen">
      <Stack.Screen options={{ title: "Losuj moment", headerLargeTitle: true }} />
      <Lead>Jeden temat z jednego z {pool ? pool.length : 2825} odcinków. Klikasz i oglądasz od tej minuty.</Lead>
      <Button label="Losuj jeszcze raz" onPress={spin} disabled={spinning} style={styles.spin} />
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
      <Text tone="ink2" style={styles.empty}>
        Ten odcinek nie ma spisu treści. Losuj jeszcze raz.
      </Text>
    );
  }
  return <RandomResult key={`${data.episode.videoId}-${topic._id}`} episode={data.episode} topics={data.topics} topic={topic} intro={pick(INTROS, seededRandom(seed + 1))} />;
}

const styles = StyleSheet.create({
  spin: { alignSelf: "flex-start" },
  stage: { marginTop: 24 },
  stageThumb: { aspectRatio: undefined },
  empty: { paddingTop: 16 },
});
