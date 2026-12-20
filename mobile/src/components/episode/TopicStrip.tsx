import { Pressable, StyleSheet, View } from "react-native";
import type { Topic } from "@/data/archive";
import { formatTimestamp } from "@/lib/format";
import { useColors } from "@/theme";

type TopicStripProps = { topics: Topic[]; duration: number; active: number; onSeek: (seconds: number) => void };

const HIT_SLOP = { top: 16, bottom: 14 };

function topicLength(topics: Topic[], index: number, duration: number) {
  const end = topics[index + 1]?.startSeconds ?? duration;
  return Math.max(1, end - topics[index].startSeconds);
}

export function TopicStrip({ topics, duration, active, onSeek }: TopicStripProps) {
  const colors = useColors();
  return (
    <View style={[styles.strip, { backgroundColor: colors.caption }]} accessibilityLabel="Mapa tematów">
      {topics.map((topic, index) => (
        <Pressable
          key={topic._id}
          style={({ pressed }) => [
            styles.topic,
            { flex: topicLength(topics, index, duration), backgroundColor: index === active ? colors.yellow : pressed ? colors.captionInk : colors.captionInk2 },
          ]}
          hitSlop={HIT_SLOP}
          onPress={() => onSeek(topic.startSeconds)}
          accessibilityRole="button"
          accessibilityLabel={`${formatTimestamp(topic.startSeconds)} ${topic.title}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", gap: 3, height: 14, padding: 3, marginVertical: 12 },
  topic: { minWidth: 3 },
});
