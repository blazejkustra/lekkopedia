import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useLoreForEpisode } from "@/data/lore";
import { formatTimestamp } from "@/lib/format";
import { tierName } from "@/lib/lore";
import { useNav } from "@/lib/nav";
import { useColors } from "@/theme";

export function LoreChips({ videoId, onSeek }: { videoId: string; onSeek: (seconds: number) => void }) {
  const lore = useLoreForEpisode(videoId);
  const nav = useNav();
  const colors = useColors();
  if (!lore || lore.length === 0) {
    return null;
  }
  return (
    <View style={styles.row}>
      <Text size={14} tone="dim">
        W tym odcinku:
      </Text>
      {lore.map((item, index) => (
        <View key={`${item.slug}-${index}`} style={[styles.chip, { borderColor: colors.line }]}>
          <Pressable
            onPress={() => nav.loreEntry(item.slug)}
            accessibilityRole="link"
            accessibilityHint={tierName(item.tier)}
            hitSlop={{ top: 10, bottom: 10 }}
          >
            <Text size={14} weight="semibold">
              {item.name}
            </Text>
          </Pressable>
          {item.startSeconds !== null && (
            <Pressable onPress={() => onSeek(item.startSeconds ?? 0)} accessibilityRole="button" hitSlop={10}>
              <Text mono size={12} tone="accent">
                {formatTimestamp(item.startSeconds)}
              </Text>
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 36,
  },
});
