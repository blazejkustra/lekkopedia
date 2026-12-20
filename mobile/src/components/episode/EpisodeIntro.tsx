import { StyleSheet, Switch, View } from "react-native";
import { ListStart } from "@/components/Section";
import { Text } from "@/components/Text";
import type { Episode, Topic } from "@/data/archive";
import { countLabel, formatDate, minutesLabel } from "@/lib/format";
import { openYouTube } from "@/lib/youtube";
import { gutter, useColors } from "@/theme";
import { LoreChips } from "./LoreChips";
import { People } from "./People";
import { TopicStrip } from "./TopicStrip";
import { ViewSwitch, type EpisodeView } from "./ViewSwitch";

type EpisodeIntroProps = {
  episode: Episode;
  topics: Topic[];
  activeTopic: number;
  currentTime: number | null;
  view: EpisodeView;
  onViewChange: (view: EpisodeView) => void;
  follow: boolean;
  onFollowChange: (follow: boolean) => void;
  onSeek: (seconds: number) => void;
};

function FollowToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  const colors = useColors();
  return (
    <View style={styles.follow}>
      <Text variant="meta" tone="ink2">
        podążaj za odtwarzaniem
      </Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.ink, false: colors.line }} thumbColor={colors.page} ios_backgroundColor={colors.line} />
    </View>
  );
}

function EpisodeMeta({ episode, topicCount, currentTime }: { episode: Episode; topicCount: number; currentTime: number | null }) {
  return (
    <Text variant="meta" tone="ink2">
      {formatDate(episode.date)}, {minutesLabel(episode.durationSeconds)}, {countLabel(topicCount, "temat", "tematy", "tematów")}.{" "}
      <Text underline onPress={() => openYouTube(episode.videoId, currentTime ?? 0)} accessibilityRole="link">
        Obejrzyj na YouTube
      </Text>
    </Text>
  );
}

export function EpisodeIntro(props: EpisodeIntroProps) {
  const { episode, topics, activeTopic, currentTime, view, onViewChange, follow, onFollowChange, onSeek } = props;
  return (
    <View style={styles.intro}>
      <Text variant="h1" accessibilityRole="header">
        {episode.title}
      </Text>
      <EpisodeMeta episode={episode} topicCount={topics.length} currentTime={currentTime} />
      {episode.summary ? <Text style={styles.summary}>{episode.summary}</Text> : null}
      <LoreChips videoId={episode.videoId} onSeek={onSeek} />
      <People names={episode.people} />
      {topics.length > 0 && <TopicStrip topics={topics} duration={episode.durationSeconds} active={activeTopic} onSeek={onSeek} />}
      <ViewSwitch value={view} onChange={onViewChange} />
      {view === "transcript" && <FollowToggle value={follow} onChange={onFollowChange} />}
      {view !== "transcript" && <ListStart style={styles.listStart} />}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 4, gap: 8 },
  summary: { marginTop: 8 },
  follow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, marginTop: 8 },
  listStart: { marginTop: 16 },
});
