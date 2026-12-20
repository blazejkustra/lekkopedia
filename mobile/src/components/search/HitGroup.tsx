import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Highlight } from "@/components/Highlight";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { openYouTube } from "@/lib/youtube";
import { touchTarget, useColors } from "@/theme";
import type { EpisodeGroup, Moment } from "./sections";

type MomentRowProps = { videoId: string; moment: Moment; term: string };

function MomentRow({ videoId, moment, term }: MomentRowProps) {
  const colors = useColors();
  const nav = useNav();
  const time = formatTimestamp(moment.startSeconds);
  return (
    <View style={styles.moment}>
      <Pressable
        testID="search-moment"
        onPress={() => nav.episode(videoId, moment.startSeconds)}
        style={({ pressed }) => [styles.momentLink, pressed && styles.pressed]}
        accessibilityRole="link"
      >
        <Text variant="meta" tone="ink2" tabular underline style={styles.time}>
          {time}
        </Text>
        <Text style={styles.momentText}>
          {moment.title && (
            <Text weight="bold">
              <Highlight text={moment.title} term={term} />{" "}
            </Text>
          )}
          <Highlight text={moment.text} term={term} />
        </Text>
      </Pressable>
      <Pressable
        onPress={() => openYouTube(videoId, moment.startSeconds)}
        hitSlop={8}
        style={({ pressed }) => [styles.youtube, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Otwórz w YouTube od ${time}`}
      >
        <SymbolView name={{ ios: "play.rectangle", android: "smart_display" }} size={18} tintColor={colors.ink2} />
      </Pressable>
    </View>
  );
}

export function HitGroup({ group, term }: { group: EpisodeGroup; term: string }) {
  const nav = useNav();
  const { episode, moments } = group;
  const first = moments[0];
  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <Pressable onPress={() => nav.episode(episode.videoId, first.startSeconds)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Thumb videoId={episode.videoId} title={episode.title} badge={formatTimestamp(first.startSeconds)} width={128} />
        </Pressable>
        <Pressable onPress={() => nav.episode(episode.videoId)} style={({ pressed }) => [styles.headText, pressed && styles.pressed]} accessibilityRole="link">
          <Text variant="h3" underline numberOfLines={4}>
            {episode.title}
          </Text>
          <Text variant="meta" tone="ink2">
            {formatDate(episode.date)}
          </Text>
        </Pressable>
      </View>
      {moments.map((moment) => (
        <MomentRow key={moment.key} videoId={episode.videoId} moment={moment} term={term} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { paddingVertical: 16, gap: 4 },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 8 },
  headText: { flex: 1, gap: 4 },
  moment: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  momentLink: { flex: 1, flexDirection: "row", gap: 12, minHeight: touchTarget, paddingVertical: 4 },
  pressed: { opacity: 0.6 },
  time: { width: 52, paddingTop: 3 },
  momentText: { flex: 1 },
  youtube: { paddingVertical: 8, paddingLeft: 8 },
});
