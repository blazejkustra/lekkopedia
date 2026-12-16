import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Text } from "@/components/Text";
import type { Episode, Topic } from "@/data/archive";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { openYouTube } from "@/lib/youtube";
import { useColors } from "@/theme";

type RandomResultProps = { episode: Episode; topic: Topic; intro: string };

export function RandomResult({ episode, topic, intro }: RandomResultProps) {
  const nav = useNav();
  const colors = useColors();
  const timestamp = formatTimestamp(topic.startSeconds);
  return (
    <Animated.View entering={FadeInDown.duration(260)} style={styles.result}>
      <Text mono size={13} tone="dim">
        {intro}
      </Text>
      <Text weight="bold" size={24} style={styles.title}>
        {topic.title}
      </Text>
      {topic.summary ? (
        <Text size={16} tone="soft">
          {topic.summary}
        </Text>
      ) : null}
      <Text size={13} tone="dim">
        {episode.title} · {formatDate(episode.date)} · {timestamp}
      </Text>
      <View style={styles.actions}>
        <Pressable
          onPress={() => nav.episode(episode.videoId, topic.startSeconds)}
          accessibilityRole="link"
          accessibilityLabel={`Oglądaj od ${timestamp}`}
          style={({ pressed }) => [styles.action, { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 }]}
        >
          <SymbolView name={{ ios: "play.fill", android: "play_arrow" }} size={14} tintColor={colors.accentInk} />
          <Text weight="semibold" size={15} style={{ color: colors.accentInk }}>
            Oglądaj od {timestamp}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => openYouTube(episode.videoId, topic.startSeconds)}
          accessibilityRole="link"
          accessibilityLabel="YouTube"
          style={({ pressed }) => [styles.action, { borderColor: colors.line, borderWidth: 1, opacity: pressed ? 0.6 : 1 }]}
        >
          <SymbolView name={{ ios: "arrow.up.right.square", android: "open_in_new" }} size={15} tintColor={colors.text} />
          <Text weight="semibold" size={15}>
            YouTube
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  result: { gap: 8, paddingTop: 16 },
  title: { letterSpacing: -0.5, lineHeight: 30 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderCurve: "continuous",
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
});
