import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { Episode, Segment, Topic } from "@/data/archive";
import { formatTimestamp } from "@/lib/format";
import { gutter, useColors } from "@/theme";

type Seek = (seconds: number) => void;

export type Quote = Episode["quotes"][number];

function useActiveStyle(active: boolean) {
  const colors = useColors();
  return active ? { backgroundColor: colors.panel, borderLeftColor: colors.accent } : { borderLeftColor: "transparent" };
}

export const TopicRow = memo(function TopicRow({ topic, active, onSeek }: { topic: Topic; active: boolean; onSeek: Seek }) {
  const activeStyle = useActiveStyle(active);
  return (
    <Pressable
      onPress={() => onSeek(topic.startSeconds)}
      style={({ pressed }) => [styles.row, activeStyle, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text mono size={12} tone="accent" style={styles.time}>
        {formatTimestamp(topic.startSeconds)}
      </Text>
      <View style={styles.body}>
        <Text weight="semibold" size={16}>
          {topic.title}
        </Text>
        <Text size={14} tone="dim">
          {topic.summary}
        </Text>
      </View>
    </Pressable>
  );
});

export const QuoteRow = memo(function QuoteRow({ quote, onSeek }: { quote: Quote; onSeek: Seek }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => onSeek(quote.startSeconds)}
      style={({ pressed }) => [styles.quote, { borderLeftColor: colors.accent }, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text size={17} style={styles.quoteText}>
        „{quote.text}”
      </Text>
      <Text mono size={12} tone="accent">
        {formatTimestamp(quote.startSeconds)}
      </Text>
    </Pressable>
  );
});

export const SegmentRow = memo(function SegmentRow({ segment, active, onSeek }: { segment: Segment; active: boolean; onSeek: Seek }) {
  const activeStyle = useActiveStyle(active);
  return (
    <Pressable
      onPress={() => onSeek(segment.startSeconds)}
      style={({ pressed }) => [styles.row, styles.segment, activeStyle, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text mono size={12} tone="accent" style={styles.time}>
        {formatTimestamp(segment.startSeconds)}
      </Text>
      <Text size={15} tone={active ? "text" : "soft"} style={styles.body}>
        {segment.text}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 10,
    paddingLeft: gutter - 3,
    paddingRight: gutter,
    borderLeftWidth: 3,
    minHeight: 44,
  },
  segment: { paddingVertical: 8 },
  time: { width: 56, paddingTop: 3 },
  body: { flex: 1, gap: 2 },
  pressed: { opacity: 0.6 },
  quote: { marginHorizontal: gutter, marginVertical: 8, paddingLeft: 14, borderLeftWidth: 3, gap: 4 },
  quoteText: { fontStyle: "italic" },
});
