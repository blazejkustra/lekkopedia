import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { Highlight } from "@/components/Highlight";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { formatDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { openYouTube } from "@/lib/youtube";
import { useColors } from "@/theme";
import type { EpisodeGroup, Moment } from "./sections";

type MomentRowProps = { videoId: string; moment: Moment; term: string };

function MomentRow({ videoId, moment, term }: MomentRowProps) {
  const colors = useColors();
  const nav = useNav();
  const time = formatTimestamp(moment.startSeconds);
  return (
    <View style={styles.moment}>
      <Pressable
        onPress={() => nav.episode(videoId, moment.startSeconds)}
        style={({ pressed }) => [styles.momentLink, pressed && { backgroundColor: colors.panel }]}
        accessibilityRole="link"
      >
        <Text mono size={12} tone="accent" style={styles.time}>
          {time}
        </Text>
        <Text size={15} tone="soft" style={styles.momentText}>
          {moment.title && (
            <Text size={15} weight="semibold">
              <Highlight text={moment.title} term={term} />{" "}
            </Text>
          )}
          <Highlight text={moment.text} term={term} />
        </Text>
      </Pressable>
      <Pressable
        onPress={() => openYouTube(videoId, moment.startSeconds)}
        hitSlop={8}
        style={({ pressed }) => [styles.youtube, { opacity: pressed ? 0.5 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={`Otwórz w YouTube od ${time}`}
      >
        <SymbolView name={{ ios: "play.rectangle", android: "smart_display" }} size={18} tintColor={colors.dim} />
      </Pressable>
    </View>
  );
}

export function HitGroup({ group, term }: { group: EpisodeGroup; term: string }) {
  const colors = useColors();
  const nav = useNav();
  const { episode, moments } = group;
  const first = moments[0];
  return (
    <View style={[styles.group, { borderBottomColor: colors.line }]}>
      <View style={styles.head}>
        <Pressable onPress={() => nav.episode(episode.videoId, first.startSeconds)} accessibilityElementsHidden>
          <Thumb videoId={episode.videoId} title={episode.title} badge={formatTimestamp(first.startSeconds)} width={112} />
        </Pressable>
        <Pressable onPress={() => nav.episode(episode.videoId)} style={styles.headText} accessibilityRole="link">
          <Text weight="semibold" size={15} numberOfLines={3}>
            {episode.title}
          </Text>
          <Text size={13} tone="dim">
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
  group: { paddingVertical: 12, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 2 },
  headText: { flex: 1, gap: 2 },
  moment: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  momentLink: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
    paddingVertical: 5,
    paddingHorizontal: 6,
    marginHorizontal: -6,
    borderRadius: 6,
    borderCurve: "continuous",
  },
  time: { width: 52, paddingTop: 3 },
  momentText: { flex: 1 },
  youtube: { paddingVertical: 8, paddingLeft: 8 },
});
