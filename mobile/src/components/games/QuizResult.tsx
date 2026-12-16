import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Sticker, type StickerName } from "@/components/Sticker";
import { Text } from "@/components/Text";
import { QuizButton } from "./QuizButton";
import { QUESTION_COUNT } from "./QuizHooks";

const RATINGS: Array<{ min: number; title: string; text: string; sticker: StickerName }> = [
  { min: 9, title: "Pani Kasia osobiście", text: "Wiesz więcej niż prowadzący. Podejrzane.", sticker: "zachwyt" },
  { min: 7, title: "Grupa na Facebooku na dziś", text: "Stały widz. Grupa by cię przyjęła bez pytań.", sticker: "smiech-palec" },
  { min: 4, title: "Widz z łapką w górę", text: "Oglądasz, ale czasem przewijasz. Wiemy.", sticker: "mysli" },
  { min: 0, title: "Chłopa nie ma", text: "Wyłączyłeś przy pierwszym angielskim słowie, co?", sticker: "zalamany" },
];

function ratingFor(score: number) {
  return RATINGS.find((rating) => score >= rating.min) ?? RATINGS[RATINGS.length - 1];
}

export function QuizResult({ score, onRestart }: { score: number; onRestart: () => void }) {
  const rating = ratingFor(score);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);
  return (
    <View style={styles.result}>
      <Sticker name={rating.sticker} height={160} tilt={-5} />
      <Text mono weight="bold" size={56} tone="accent" style={styles.score} accessibilityLabel={`Wynik ${score} na ${QUESTION_COUNT}`}>
        {score} / {QUESTION_COUNT}
      </Text>
      <Text weight="bold" size={28} style={styles.title} accessibilityRole="header">
        {rating.title}
      </Text>
      <Text size={17} tone="soft" style={styles.center}>
        {rating.text}
      </Text>
      <View style={styles.again}>
        <QuizButton label="Jeszcze raz" icon={{ ios: "arrow.clockwise", android: "refresh" }} onPress={onRestart} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { alignItems: "center", paddingVertical: 24, gap: 4 },
  score: { lineHeight: 66, fontVariant: ["tabular-nums"] },
  title: { textAlign: "center", lineHeight: 34 },
  center: { textAlign: "center" },
  again: { flexDirection: "row", alignSelf: "stretch", marginTop: 20 },
});
