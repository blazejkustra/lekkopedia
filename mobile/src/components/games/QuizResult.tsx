import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Sticker, type StickerName } from "@/components/Sticker";
import { Text } from "@/components/Text";
import { Button } from "@/components/Button";
import { useColors } from "@/theme";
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
  const colors = useColors();
  const rating = ratingFor(score);
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);
  return (
    <View style={[styles.result, { borderTopColor: colors.ink }]}>
      <View style={styles.text}>
        <Text variant="display" accessibilityLabel={`Wynik ${score} na ${QUESTION_COUNT}`}>
          {score} / {QUESTION_COUNT}
        </Text>
        <Text variant="h2" accessibilityRole="header">
          {rating.title}
        </Text>
        <Text>{rating.text}</Text>
        <Button label="Jeszcze raz" onPress={onRestart} style={styles.again} />
      </View>
      <Sticker name={rating.sticker} height={112} tilt={-5} />
    </View>
  );
}

const styles = StyleSheet.create({
  result: { flexDirection: "row", alignItems: "flex-start", gap: 16, borderTopWidth: 2, paddingTop: 24 },
  text: { flex: 1, gap: 8 },
  again: { alignSelf: "flex-start", marginTop: 8 },
});
