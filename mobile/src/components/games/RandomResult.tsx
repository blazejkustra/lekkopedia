import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Button } from "@/components/Button";
import { Spoken } from "@/components/Caption";
import { Text } from "@/components/Text";
import type { Episode, Topic } from "@/data/archive";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { openYouTube } from "@/lib/youtube";

function quoteInTopic(episode: Episode, topics: Topic[], topic: Topic) {
  const next = topics.find((candidate) => candidate.startSeconds > topic.startSeconds);
  const end = next?.startSeconds ?? episode.durationSeconds;
  return episode.quotes.find((quote) => quote.startSeconds >= topic.startSeconds && quote.startSeconds < end);
}

type RandomResultProps = { episode: Episode; topics: Topic[]; topic: Topic; intro: string };

export function RandomResult({ episode, topics, topic, intro }: RandomResultProps) {
  const nav = useNav();
  const timestamp = formatTimestamp(topic.startSeconds);
  const quote = quoteInTopic(episode, topics, topic);
  return (
    <Animated.View entering={FadeInDown.duration(260)} style={styles.result}>
      <Text variant="meta" tone="ink2">
        {intro}
      </Text>
      {quote && <Spoken text={quote.text} />}
      <Text variant="h2" accessibilityRole="header">
        {topic.title}
      </Text>
      {topic.summary ? <Text>{topic.summary}</Text> : null}
      <Text variant="meta" tone="ink2">
        {episode.title} ({formatDate(episode.date)}), od {timestamp}
      </Text>
      <View style={styles.actions}>
        <Button label={`Oglądaj od ${timestamp}`} onPress={() => nav.episode(episode.videoId, topic.startSeconds)} />
        <Button label="YouTube" kind="secondary" onPress={() => openYouTube(episode.videoId, topic.startSeconds)} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  result: { gap: 8, paddingTop: 16 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
});
