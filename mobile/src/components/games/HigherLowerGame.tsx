import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Button } from "@/components/Button";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { GameEpisode } from "@/data/types";
import { useNav } from "@/lib/nav";
import { pick } from "@/lib/random";
import { readStoredNumber, writeStored } from "@/lib/storage";
import { useColors } from "@/theme";
import { HigherLowerCount, type CountState } from "./HigherLowerCount";

type Guess = "higher" | "lower";
type Phase = "guessing" | "right" | "wrong";

const BEST_KEY = "lekkopedia-wyzej-nizej-wyswietlenia";
const NEXT_ROUND_MS = 1400;

function isCorrect(left: GameEpisode, right: GameEpisode, guess: Guess) {
  const difference = right.viewCount - left.viewCount;
  return difference === 0 || (guess === "higher" ? difference > 0 : difference < 0);
}

function drawOther(pool: GameEpisode[], current: GameEpisode) {
  return pick(pool.filter((episode) => episode.videoId !== current.videoId));
}

function EpisodeSide({ episode, state }: { episode: GameEpisode; state: CountState }) {
  const nav = useNav();
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.side}>
      <Pressable onPress={() => nav.episode(episode.videoId)} disabled={state === "hidden"} accessibilityRole="link" accessibilityLabel={episode.title}>
        <Thumb videoId={episode.videoId} title={episode.title} />
      </Pressable>
      <Text variant="h3" numberOfLines={3} style={styles.title}>
        {episode.title}
      </Text>
      <HigherLowerCount count={episode.viewCount} state={state} />
    </Animated.View>
  );
}

function Score({ score, best }: { score: number; best: number }) {
  return (
    <Text variant="meta" tone="ink2">
      Wynik{" "}
      <Text variant="meta" weight="bold" tone="ink">
        {score}
      </Text>
      , rekord{" "}
      <Text variant="meta" weight="bold" tone="ink">
        {best}
      </Text>
    </Text>
  );
}

function GameOver({ score, onRestart }: { score: number; onRestart: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.verdict}>
      <Text weight="bold" tone="bad">
        Chłopa nie ma. Koniec przy wyniku {score}.
      </Text>
      <Button label="Jeszcze raz" onPress={onRestart} style={styles.restart} />
    </Animated.View>
  );
}

function OpenLink({ episode }: { episode: GameEpisode }) {
  const nav = useNav();
  return (
    <Pressable onPress={() => nav.episode(episode.videoId)} accessibilityRole="link" style={styles.link}>
      <Text variant="meta" tone="ink2">
        <Text variant="meta" underline>
          Otwórz „{episode.title}”
        </Text>
      </Text>
    </Pressable>
  );
}

export function HigherLowerGame({ pool }: { pool: GameEpisode[] }) {
  const colors = useColors();
  const [left, setLeft] = useState(() => pick(pool));
  const [right, setRight] = useState(() => drawOther(pool, left));
  const [phase, setPhase] = useState<Phase>("guessing");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readStoredNumber(BEST_KEY));

  useEffect(() => {
    if (phase !== "right") {
      return;
    }
    const timer = setTimeout(() => {
      setLeft(right);
      setRight(drawOther(pool, right));
      setPhase("guessing");
    }, NEXT_ROUND_MS);
    return () => clearTimeout(timer);
  }, [phase, pool, right]);

  const guess = (choice: Guess) => {
    if (!isCorrect(left, right, choice)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setPhase("wrong");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const nextScore = score + 1;
    setScore(nextScore);
    setPhase("right");
    if (nextScore > best) {
      setBest(nextScore);
      writeStored(BEST_KEY, String(nextScore));
    }
  };

  const restart = () => {
    const first = pick(pool);
    setLeft(first);
    setRight(drawOther(pool, first));
    setScore(0);
    setPhase("guessing");
  };

  return (
    <View style={styles.game}>
      <Score score={score} best={best} />
      <View style={[styles.board, { borderTopColor: colors.ink }]}>
        <EpisodeSide key={`left-${left.videoId}`} episode={left} state="known" />
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <EpisodeSide key={`right-${right.videoId}`} episode={right} state={phase === "guessing" ? "hidden" : "revealed"} />
      </View>
      <View style={styles.middle}>
        <Text>
          Drugi odcinek{"\n"}
          <Text weight="bold">ma więcej czy mniej wyświetleń?</Text>
        </Text>
        {phase === "guessing" && (
          <View style={styles.buttons}>
            <Button testID="higher-button" label="Więcej" onPress={() => guess("higher")} style={styles.choice} />
            <Button testID="lower-button" label="Mniej" onPress={() => guess("lower")} style={styles.choice} />
          </View>
        )}
        {phase === "right" && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.right}>
            <Text weight="bold" tone="good">
              Zgadza się.
            </Text>
          </Animated.View>
        )}
        {phase === "wrong" && <GameOver score={score} onRestart={restart} />}
      </View>
      {phase !== "guessing" && <OpenLink episode={right} />}
    </View>
  );
}

const styles = StyleSheet.create({
  game: { gap: 16 },
  board: { flexDirection: "row", gap: 12, borderTopWidth: 2, paddingTop: 16 },
  side: { flex: 1, gap: 8 },
  title: { minHeight: 69 },
  divider: { width: 1 },
  middle: { gap: 12 },
  buttons: { flexDirection: "row", gap: 12 },
  choice: { flex: 1 },
  right: { minHeight: 44, justifyContent: "center" },
  verdict: { gap: 12 },
  restart: { alignSelf: "flex-start" },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
});
