import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Spoken } from "@/components/Caption";
import { Text } from "@/components/Text";
import type { Episode, Segment, Topic } from "@/data/archive";
import { formatTimestamp } from "@/lib/format";
import { gutter, useColors } from "@/theme";

type Seek = (seconds: number) => void;

export type Quote = Episode["quotes"][number];

function Time({ seconds, active = false }: { seconds: number; active?: boolean }) {
  return (
    <Text variant="meta" tone={active ? "ink" : "ink2"} weight={active ? "bold" : "regular"} tabular style={styles.time}>
      {formatTimestamp(seconds)}
    </Text>
  );
}

export const TopicRow = memo(function TopicRow({ topic, active, onSeek }: { topic: Topic; active: boolean; onSeek: Seek }) {
  const colors = useColors();
  return (
    <Pressable
      testID="topic-row"
      onPress={() => onSeek(topic.startSeconds)}
      style={({ pressed }) => [styles.row, styles.topic, { borderLeftColor: active ? colors.ink : "transparent" }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Time seconds={topic.startSeconds} active={active} />
      <View style={styles.body}>
        <Text variant="h3">{topic.title}</Text>
        <Text>{topic.summary}</Text>
      </View>
    </Pressable>
  );
});

export const QuoteRow = memo(function QuoteRow({ quote, onSeek }: { quote: Quote; onSeek: Seek }) {
  return (
    <Pressable testID="quote-row" onPress={() => onSeek(quote.startSeconds)} style={({ pressed }) => [styles.row, styles.quote, pressed && styles.pressed]} accessibilityRole="button">
      <Time seconds={quote.startSeconds} />
      <View style={styles.body}>
        <Spoken text={quote.text} variant="body" weight="regular" />
      </View>
    </Pressable>
  );
});

export const SegmentRow = memo(function SegmentRow({ segment, active, onSeek }: { segment: Segment; active: boolean; onSeek: Seek }) {
  return (
    <Pressable testID="transcript-row" onPress={() => onSeek(segment.startSeconds)} style={({ pressed }) => [styles.row, styles.line, pressed && styles.pressed]} accessibilityRole="button">
      <Time seconds={segment.startSeconds} active={active} />
      {active ? (
        <View style={styles.body}>
          <Spoken text={segment.text} variant="body" weight="regular" />
        </View>
      ) : (
        <Text style={styles.body}>{segment.text}</Text>
      )}
    </Pressable>
  );
});

export const TopicHeadingRow = memo(function TopicHeadingRow({ topic, onSeek }: { topic: Topic; onSeek: Seek }) {
  return (
    <Pressable onPress={() => onSeek(topic.startSeconds)} style={({ pressed }) => [styles.row, styles.heading, pressed && styles.pressed]} accessibilityRole="header">
      <Time seconds={topic.startSeconds} />
      <Text variant="h3" style={styles.body}>
        {topic.title}
      </Text>
    </Pressable>
  );
});

export function TopicSeparator() {
  const colors = useColors();
  return <View style={[styles.separator, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline", gap: 12, paddingHorizontal: gutter, minHeight: 44 },
  topic: { paddingVertical: 12, paddingLeft: gutter - 3, borderLeftWidth: 3 },
  quote: { paddingVertical: 6 },
  line: { paddingVertical: 4 },
  heading: { paddingTop: 24, paddingBottom: 8 },
  time: { width: 52 },
  body: { flex: 1, gap: 4 },
  pressed: { opacity: 0.6 },
  separator: { height: 1, marginHorizontal: gutter },
});
