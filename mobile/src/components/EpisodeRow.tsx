import { Pressable, StyleSheet, View } from "react-native";
import { formatDate } from "@/lib/format";
import { useColors } from "@/theme";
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
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole="link"
    >
      <Thumb videoId={videoId} title={title} badge={badge} width={132} />
      <View style={styles.body}>
        <Text weight="semibold" size={15} numberOfLines={3}>
          {title}
        </Text>
        <Text size={13} tone="dim">
          {meta ?? formatDate(date)}
        </Text>
        {summary ? (
          <Text size={14} tone="soft" numberOfLines={2}>
            {summary}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: "flex-start" },
  body: { flex: 1, gap: 2 },
});
