import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { TimelineEvent } from "@/data/types";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { useColors, type Colors } from "@/theme";

type Moment = NonNullable<TimelineEvent["moments"]>[number];

const RAIL_WIDTH = 28;
const DOT_SIZE = 12;
const DOT_TOP = 4;

function eventDate(event: TimelineEvent) {
  return event.endDate ? `${formatDate(event.date)} do ${formatDate(event.endDate)}` : formatDate(event.date);
}

function eventMoments(event: TimelineEvent): Moment[] {
  if (event.moments && event.moments.length > 0) {
    return event.moments;
  }
  return event.episode ? [{ episode: event.episode, startSeconds: null }] : [];
}

function isRange(event: TimelineEvent) {
  return Boolean(event.endDate) && event.endDate !== event.date;
}

function dotStyle(event: TimelineEvent, colors: Colors) {
  const filled = event.kind === "start" || event.kind === "notable";
  return {
    height: isRange(event) ? DOT_SIZE * 2.5 : DOT_SIZE,
    borderColor: filled ? colors.accent : colors.strip,
    backgroundColor: filled ? colors.accent : colors.bg,
  };
}

function Rail({ event, isFirst, isLast }: { event: TimelineEvent; isFirst: boolean; isLast: boolean }) {
  const colors = useColors();
  const dashed = event.kind === "gap";
  return (
    <View style={styles.rail}>
      {!isLast && (
        <View
          style={[
            styles.line,
            { top: isFirst ? DOT_TOP : 0 },
            dashed ? [styles.dashed, { borderColor: colors.strip }] : { backgroundColor: colors.line },
          ]}
        />
      )}
      {isLast && !isFirst && <View style={[styles.line, styles.lastLine, { backgroundColor: colors.line }]} />}
      <View style={[styles.dot, dotStyle(event, colors)]} />
    </View>
  );
}

function MainMoment({ moment, description }: { moment: Moment; description: string }) {
  const nav = useNav();
  return (
    <Pressable
      onPress={() => nav.episode(moment.episode.videoId, moment.startSeconds)}
      style={({ pressed }) => [styles.main, { opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole="link"
    >
      <Thumb videoId={moment.episode.videoId} title={moment.episode.title} width={112} />
      <Text size={14} tone="soft" style={styles.mainText}>
        {description}
      </Text>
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
          style={({ pressed }) => [styles.moreRow, { opacity: pressed ? 0.6 : 1 }]}
          accessibilityRole="link"
        >
          <Text size={14} tone="accent">
            {moment.episode.title}
            <Text size={14} tone="dim">
              {" "}
              · {formatDate(moment.episode.date)}
            </Text>
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

type TimelineEventRowProps = { event: TimelineEvent; isFirst: boolean; isLast: boolean };

export function TimelineEventRow({ event, isFirst, isLast }: TimelineEventRowProps) {
  const [main, ...more] = eventMoments(event);
  return (
    <View style={styles.row}>
      <Rail event={event} isFirst={isFirst} isLast={isLast} />
      <View style={styles.body}>
        <Text mono size={12} tone="dim">
          {eventDate(event)}
        </Text>
        <Text weight="semibold" size={16}>
          {event.title}
          {event.uncertain && (
            <Text size={16} tone="dim">
              {" "}
              (niepewne)
            </Text>
          )}
        </Text>
        {main ? (
          <MainMoment moment={main} description={event.description} />
        ) : (
          <Text size={14} tone="soft">
            {event.description}
          </Text>
        )}
        {more.length > 0 && <MomentLinks moments={more} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  rail: { width: RAIL_WIDTH },
  line: { position: "absolute", left: DOT_SIZE / 2 - 1, width: 2, bottom: 0 },
  lastLine: { top: 0, bottom: undefined, height: DOT_TOP },
  dashed: { borderWidth: 1, borderStyle: "dashed", backgroundColor: "transparent" },
  dot: { position: "absolute", top: DOT_TOP, left: 0, width: DOT_SIZE, borderRadius: DOT_SIZE / 2, borderWidth: 2 },
  body: { flex: 1, gap: 4, paddingBottom: 24 },
  main: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 4 },
  mainText: { flex: 1 },
  more: { marginTop: 4 },
  moreRow: { paddingVertical: 4 },
});
