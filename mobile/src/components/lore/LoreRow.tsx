import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import type { LoreEntry } from "@/data/types";
import { episodesLabel, formatDate } from "@/lib/format";
import { useColors } from "@/theme";

export function LoreRow({ entry, onPress }: { entry: LoreEntry; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text weight="semibold" size={18}>
        {entry.name}
      </Text>
      <Text size={15} tone="soft" numberOfLines={2}>
        {entry.description}
      </Text>
      <Text size={13} tone="dim">
        {episodesLabel(entry.episodeCount)} · od {formatDate(entry.first.episode.date)} · ostatnio {formatDate(entry.lastSeen.episode.date)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { gap: 2, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
