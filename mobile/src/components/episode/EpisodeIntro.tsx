import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { Text } from "@/components/Text";
import type { Episode, Topic } from "@/data/archive";
import { formatDate, formatTimestamp } from "@/lib/format";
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

function YouTubeButton({ videoId, seconds }: { videoId: string; seconds: number | null }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={() => openYouTube(videoId, seconds ?? 0)}
      style={({ pressed }) => [styles.youtube, { borderColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole="link"
      accessibilityLabel="Otwórz w YouTube"
    >
      <SymbolView name={{ ios: "play.rectangle.fill", android: "smart_display" }} size={18} tintColor={colors.accent} />
      <Text size={14} weight="semibold">
        YouTube
      </Text>
      {seconds !== null && seconds > 0 && (
        <Text mono size={12} tone="dim">
          od {formatTimestamp(seconds)}
        </Text>
      )}
    </Pressable>
  );
}

function FollowToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  const colors = useColors();
  return (
    <View style={styles.follow}>
      <Text size={14} tone="dim">
        podążaj za odtwarzaniem
      </Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent }} />
    </View>
  );
}

export function EpisodeIntro(props: EpisodeIntroProps) {
  const { episode, topics, activeTopic, currentTime, view, onViewChange, follow, onFollowChange, onSeek } = props;
  return (
    <View style={styles.intro}>
      <Text weight="bold" size={22} style={styles.title} accessibilityRole="header">
        {episode.title}
      </Text>
      <Text size={14} tone="dim">
        {formatDate(episode.date)} · {formatTimestamp(episode.durationSeconds)} · {topics.length} tematów
      </Text>
      <YouTubeButton videoId={episode.videoId} seconds={currentTime} />
      {episode.summary ? (
        <Text size={15} tone="soft">
          {episode.summary}
        </Text>
      ) : null}
      <LoreChips videoId={episode.videoId} onSeek={onSeek} />
      <People names={episode.people} />
      {topics.length > 0 && (
        <TopicStrip topics={topics} duration={episode.durationSeconds} active={activeTopic} onSeek={onSeek} />
      )}
      <ViewSwitch value={view} onChange={onViewChange} />
      {view === "transcript" && <FollowToggle value={follow} onChange={onFollowChange} />}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 8, gap: 10 },
  title: { letterSpacing: -0.3, lineHeight: 28 },
  youtube: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  follow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
