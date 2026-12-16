import { Pressable, StyleSheet, View } from "react-native";
import type { Topic } from "@/data/archive";
import { formatTimestamp } from "@/lib/format";
import { useColors } from "@/theme";

type TopicStripProps = { topics: Topic[]; duration: number; active: number; onSeek: (seconds: number) => void };

function topicLength(topics: Topic[], index: number, duration: number) {
  const end = topics[index + 1]?.startSeconds ?? duration;
  return Math.max(1, end - topics[index].startSeconds);
}

export function TopicStrip({ topics, duration, active, onSeek }: TopicStripProps) {
  const colors = useColors();
  return (
    <View style={styles.strip} accessibilityLabel="Mapa tematów">
      {topics.map((topic, index) => {
        const isActive = index === active;
        return (
          <Pressable
            key={topic._id}
            style={[styles.hit, { flex: topicLength(topics, index, duration) }]}
            onPress={() => onSeek(topic.startSeconds)}
            accessibilityRole="button"
            accessibilityLabel={`${formatTimestamp(topic.startSeconds)} ${topic.title}`}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.bar,
                  {
                    height: isActive ? 14 : pressed ? 11 : 8,
                    backgroundColor: isActive ? colors.accent : colors.strip,
                  },
                ]}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", alignItems: "flex-end", gap: 2, height: 44 },
  hit: { minWidth: 4, height: 44, justifyContent: "flex-end" },
  bar: { borderRadius: 2 },
});
