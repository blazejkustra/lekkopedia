import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { LoreEntry } from "@/data/types";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useColors } from "@/theme";

type Appearance = LoreEntry["first"];

export function AppearanceCard({ label, appearance, onPress }: { label: string; appearance: Appearance; onPress: () => void }) {
  const colors = useColors();
  const { episode, startSeconds } = appearance;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.card, { backgroundColor: colors.panel, opacity: pressed ? 0.7 : 1 }]}
    >
      <Thumb
        videoId={episode.videoId}
        title={episode.title}
        badge={startSeconds === null ? undefined : formatTimestamp(startSeconds)}
        width={132}
      />
      <View style={styles.text}>
        <Text size={13} tone="dim">
          {label}
        </Text>
        <Text weight="semibold" size={15} numberOfLines={3}>
          {episode.title}
        </Text>
        <Text size={13} tone="dim">
          {formatDate(episode.date)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 12, borderCurve: "continuous", padding: 10 },
  text: { flex: 1, gap: 2 },
});
