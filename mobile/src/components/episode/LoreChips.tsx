import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useLoreForEpisode } from "@/data/lore";
import { formatTimestamp } from "@/lib/format";
import { tierName } from "@/lib/lore";
import { useNav } from "@/lib/nav";
import { touchTarget } from "@/theme";

export function LoreChips({ videoId, onSeek }: { videoId: string; onSeek: (seconds: number) => void }) {
  const lore = useLoreForEpisode(videoId);
  const nav = useNav();
  if (!lore || lore.length === 0) {
    return null;
  }
  return (
    <View style={styles.row}>
      <Text variant="meta" tone="ink2" style={styles.label}>
        W tym odcinku
      </Text>
      {lore.map((item, index) => (
        <View key={`${item.slug}-${index}`} style={styles.item}>
          <Pressable onPress={() => nav.loreEntry(item.slug)} accessibilityRole="link" accessibilityHint={tierName(item.tier)} style={styles.target}>
            <Text underline>{item.name}</Text>
          </Pressable>
          {item.startSeconds !== null && (
            <Pressable
              onPress={() => onSeek(item.startSeconds ?? 0)}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, przewiń do ${formatTimestamp(item.startSeconds)}`}
              style={styles.target}
            >
              <Text variant="meta" tone="ink2" underline>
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
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16 },
  label: { lineHeight: touchTarget },
  item: { flexDirection: "row", alignItems: "center", gap: 8 },
  target: { minHeight: touchTarget, justifyContent: "center" },
});
