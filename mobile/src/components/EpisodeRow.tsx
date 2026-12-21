import { Pressable, StyleSheet, View } from "react-native";
import { formatDate } from "@/lib/format";
import { Text } from "./Text";
import { Thumb } from "./Thumb";

type EpisodeRowProps = {
  videoId: string;
  title: string;
  date?: string;
  summary?: string;
  badge?: string;
  meta?: string;
  onPress: () => void;
};

export function EpisodeRow({ videoId, title, date, summary, badge, meta, onPress }: EpisodeRowProps) {
  return (
    <Pressable testID="episode-row" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="link">
      <Thumb videoId={videoId} title={title} badge={badge} width={128} />
      <View style={styles.body}>
        <Text variant="h3" underline numberOfLines={4}>
          {title}
        </Text>
        <Text variant="meta" tone="ink2">
          {meta ?? formatDate(date)}
        </Text>
        {summary ? <Text numberOfLines={2}>{summary}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 12, alignItems: "flex-start" },
  body: { flex: 1, gap: 4 },
  pressed: { opacity: 0.6 },
});
