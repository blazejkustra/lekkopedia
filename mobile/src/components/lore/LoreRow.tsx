import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import type { LoreEntry } from "@/data/types";
import { episodesLabel, formatDate } from "@/lib/format";

export function LoreRow({ entry, onPress }: { entry: LoreEntry; onPress: () => void }) {
  return (
    <Pressable testID="lore-row" onPress={onPress} accessibilityRole="link" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text variant="h3" underline>
        {entry.name}
      </Text>
      <Text numberOfLines={2}>{entry.description}</Text>
      <Text variant="meta" tone="ink2">
        {episodesLabel(entry.episodeCount)}, od {formatDate(entry.first.episode.date)}, ostatnio {formatDate(entry.lastSeen.episode.date)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { gap: 4, paddingVertical: 12 },
  pressed: { opacity: 0.6 },
});
