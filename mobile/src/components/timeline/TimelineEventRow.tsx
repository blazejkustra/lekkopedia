import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { TimelineEvent } from "@/data/types";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { touchTarget } from "@/theme";

type Moment = NonNullable<TimelineEvent["moments"]>[number];

function eventDate(event: TimelineEvent) {
  return event.endDate ? `${formatDate(event.date)} do ${formatDate(event.endDate)}` : formatDate(event.date);
}

function eventMoments(event: TimelineEvent): Moment[] {
  if (event.moments && event.moments.length > 0) {
    return event.moments;
  }
  return event.episode ? [{ episode: event.episode, startSeconds: null }] : [];
}

function EventEpisode({ moment }: { moment: Moment }) {
  const nav = useNav();
  const { episode, startSeconds } = moment;
  return (
    <Pressable
      onPress={() => nav.episode(episode.videoId, startSeconds)}
      style={({ pressed }) => [styles.episode, pressed && styles.pressed]}
      accessibilityRole="link"
    >
      <Thumb videoId={episode.videoId} title={episode.title} width={128} />
      <View style={styles.episodeText}>
        <Text weight="bold" underline>
          {episode.title}
        </Text>
        <Text variant="meta" tone="ink2">
          {formatDate(episode.date)}
        </Text>
      </View>
    </Pressable>
  );
}

function MomentLinks({ moments }: { moments: Moment[] }) {
  const nav = useNav();
  return (
    <View style={styles.more}>
      {moments.map((moment) => (
        <Pressable
          key={`${moment.episode.videoId}-${moment.startSeconds}`}
          onPress={() => nav.episode(moment.episode.videoId, moment.startSeconds)}
          style={({ pressed }) => [styles.moreRow, pressed && styles.pressed]}
          accessibilityRole="link"
        >
          <Text variant="meta" tone="ink2">
            <Text variant="meta" underline>
              {moment.episode.title}
            </Text>{" "}
            ({formatDate(moment.episode.date)})
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function TimelineEventRow({ event }: { event: TimelineEvent }) {
  const [main, ...more] = eventMoments(event);
  return (
    <View style={styles.row}>
      <Text variant="meta" tone="ink2">
        {eventDate(event)}
      </Text>
      <Text variant="h3" accessibilityRole="header">
        {event.title}
        {event.uncertain && (
          <Text variant="meta" weight="regular" tone="ink2">
            {" "}
            (niepewne)
          </Text>
        )}
      </Text>
      <Text style={styles.description}>{event.description}</Text>
      {main && <EventEpisode moment={main} />}
      {more.length > 0 && <MomentLinks moments={more} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 4, paddingVertical: 16 },
  description: { marginTop: 4 },
  episode: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginTop: 12 },
  episodeText: { flex: 1, gap: 4 },
  pressed: { opacity: 0.6 },
  more: { marginTop: 8 },
  moreRow: { minHeight: touchTarget, justifyContent: "center" },
});
