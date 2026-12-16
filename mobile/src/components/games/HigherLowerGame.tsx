import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Sticker } from "@/components/Sticker";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { GameEpisode } from "@/data/types";
import { useNav } from "@/lib/nav";
import { pick } from "@/lib/random";
import { readStoredNumber, writeStored } from "@/lib/storage";
import { useColors } from "@/theme";
import { QuizButton } from "./QuizButton";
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
      <Text weight="semibold" size={15} numberOfLines={3} style={styles.title}>
        {episode.title}
      </Text>
      <HigherLowerCount count={episode.viewCount} state={state} />
    </Animated.View>
  );
}

function Score({ score, best }: { score: number; best: number }) {
  return (
    <Text mono size={14} tone="dim">
      Wynik{" "}
      <Text mono weight="bold" size={14}>
        {score}
      </Text>{" "}
      · rekord{" "}
      <Text mono weight="bold" size={14}>
        {best}
      </Text>
    </Text>
  );
}

function GameOver({ score, onRestart }: { score: number; onRestart: () => void }) {
  return (
    <Animated.View entering={ZoomIn.duration(250)} style={styles.verdict}>
      <Sticker name="reka-na-czole" height={120} tilt={-4} />
      <Text weight="semibold" size={17} tone="bad" style={styles.center}>
        Chłopa nie ma. Koniec przy wyniku {score}.
      </Text>
      <View style={styles.buttons}>
        <QuizButton label="Jeszcze raz" icon={{ ios: "arrow.clockwise", android: "refresh" }} onPress={onRestart} />
      </View>
    </Animated.View>
  );
}

function RightVerdict() {
  const colors = useColors();
  return (
    <Animated.View entering={ZoomIn.duration(200)} style={styles.right}>
      <SymbolView name={{ ios: "checkmark.circle.fill", android: "check_circle" }} tintColor={colors.good} size={22} />
      <Text weight="semibold" size={17} tone="good">
        Zgadza się.
      </Text>
    </Animated.View>
  );
}

function OpenLink({ episode }: { episode: GameEpisode }) {
  const nav = useNav();
  return (
    <Pressable onPress={() => nav.episode(episode.videoId)} accessibilityRole="link" hitSlop={8} style={styles.link}>
      {({ pressed }) => (
        <Text size={14} tone="accent" style={[styles.center, { opacity: pressed ? 0.6 : 1 }]}>
          Otwórz „{episode.title}”
        </Text>
      )}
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
      <View style={styles.board}>
        <EpisodeSide key={`left-${left.videoId}`} episode={left} state="known" />
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <EpisodeSide key={`right-${right.videoId}`} episode={right} state={phase === "guessing" ? "hidden" : "revealed"} />
      </View>
      <View style={styles.middle}>
        <Text size={16} style={styles.center}>
          Ten po prawej{"\n"}
          <Text weight="semibold" size={16}>
            ma więcej czy mniej wyświetleń?
          </Text>
        </Text>
        {phase === "guessing" && (
          <View style={styles.buttons}>
            <QuizButton label="Więcej" icon={{ ios: "arrow.up", android: "arrow_upward" }} onPress={() => guess("higher")} />
            <QuizButton label="Mniej" icon={{ ios: "arrow.down", android: "arrow_downward" }} onPress={() => guess("lower")} />
          </View>
        )}
        {phase === "right" && <RightVerdict />}
        {phase === "wrong" && <GameOver score={score} onRestart={restart} />}
      </View>
      {phase !== "guessing" && <OpenLink episode={right} />}
    </View>
  );
}

const styles = StyleSheet.create({
  game: { gap: 16 },
  board: { flexDirection: "row", gap: 12 },
  side: { flex: 1, gap: 8 },
  title: { minHeight: 63 },
  divider: { width: StyleSheet.hairlineWidth },
  middle: { gap: 14, alignItems: "stretch" },
  buttons: { flexDirection: "row", gap: 12 },
  right: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", minHeight: 52 },
  verdict: { alignItems: "center", gap: 10 },
  center: { textAlign: "center" },
  link: { alignSelf: "center" },
});
