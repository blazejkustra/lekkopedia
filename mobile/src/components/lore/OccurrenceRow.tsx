import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { LoreOccurrence } from "@/data/types";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useColors } from "@/theme";

export function OccurrenceRow({ occurrence, onPress }: { occurrence: LoreOccurrence; onPress: () => void }) {
  const colors = useColors();
  const { episode, startSeconds } = occurrence;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={styles.side}>
        <Thumb videoId={episode.videoId} title={episode.title} width={96} />
        <Text mono size={12} tone="accent">
          {startSeconds === null ? "odcinek" : formatTimestamp(startSeconds)}
        </Text>
      </View>
      <View style={styles.text}>
        <Text weight="semibold" size={15} numberOfLines={2}>
          {episode.title}
        </Text>
        <Text size={14} tone="soft" numberOfLines={2}>
          {occurrence.text}
        </Text>
        <Text size={13} tone="dim">
          {formatDate(episode.date)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  side: { gap: 4 },
  text: { flex: 1, gap: 2 },
});
