import { Pressable, StyleSheet, View } from "react-native";
import { PhraseHighlight } from "@/components/Highlight";
import { Text } from "@/components/Text";
import type { LoreOccurrence } from "@/data/types";
import { excerptAround, foldForSearch } from "@/lib/excerpt";
import { formatDate, formatTimestamp } from "@/lib/format";

function firstSpokenPhrase(text: string, phrases: string[]) {
  const folded = foldForSearch(text);
  return phrases.find((phrase) => folded.includes(foldForSearch(phrase))) ?? phrases[0];
}

type OccurrenceRowProps = { occurrence: LoreOccurrence; phrases: string[]; onPress: () => void };

export function OccurrenceRow({ occurrence, phrases, onPress }: OccurrenceRowProps) {
  const { episode, startSeconds, text } = occurrence;
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text variant="meta" tone="ink2" tabular underline style={styles.time}>
        {startSeconds === null ? "odcinek" : formatTimestamp(startSeconds)}
      </Text>
      <View style={styles.body}>
        <Text>
          <PhraseHighlight text={excerptAround(text, firstSpokenPhrase(text, phrases))} phrases={phrases} />
        </Text>
        <Text variant="meta" tone="ink2">
          {episode.title} ({formatDate(episode.date)})
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline", gap: 12, paddingVertical: 12 },
  pressed: { opacity: 0.6 },
  time: { width: 56 },
  body: { flex: 1, gap: 4 },
});
