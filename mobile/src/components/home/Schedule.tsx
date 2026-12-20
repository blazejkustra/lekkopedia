import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useEpisode } from "@/data/archive";
import { useNextEpisodeEstimate } from "@/data/content";
import type { NextEpisodeEstimate } from "@/data/types";
import { formatAgo, formatTimestamp, splitDuration } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { touchTarget, useColors } from "@/theme";

const SHORT_WEEKDAYS = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];
const DAY_MS = 86_400_000;
const LATE_WINDOW_MS = 6 * 3_600_000;
const LATEST_TOPICS = 6;

function useNow(intervalMs: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function scheduleLabel(estimate: NextEpisodeEstimate) {
  const days = [...estimate.weekdays].sort((a, b) => a - b);
  const isWorkweek = days.join(",") === "1,2,3,4,5";
  const daysLabel = isWorkweek ? "pn–pt" : days.map((day) => SHORT_WEEKDAYS[day]).join(", ");
  return `Zwykle ${daysLabel}, ${estimate.typicalTime}.`;
}

function nextSlot(estimate: NextEpisodeEstimate, now: number) {
  if (estimate.nextAt === null || now <= estimate.nextAt + LATE_WINDOW_MS) {
    return estimate.nextAt;
  }
  let slot = estimate.nextAt;
  while (slot <= now || !estimate.weekdays.includes(new Date(slot).getDay())) {
    slot += DAY_MS;
  }
  return slot;
}

function isOverdue(estimate: NextEpisodeEstimate, now: number) {
  const slot = nextSlot(estimate, now);
  return slot !== null && slot <= now && estimate.latest.publishedAt < slot;
}

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

function CountdownPart({ value, unit, leading = false }: { value: string; unit: string; leading?: boolean }) {
  return (
    <View style={leading ? styles.leadingPart : styles.part}>
      <Text variant="display" tabular>
        {value}
      </Text>
      <Text variant="meta" tone="ink2">
        {unit}
      </Text>
    </View>
  );
}

function Colon() {
  return (
    <Text variant="display" tabular style={styles.colon}>
      :
    </Text>
  );
}

function Countdown({ target, now }: { target: number; now: number }) {
  const { days, hours, minutes, seconds } = splitDuration(target - now);
  return (
    <View style={styles.countdown} accessible accessibilityRole="timer" accessibilityLabel="Czas do następnego odcinka">
      {days > 0 && (
        <View style={styles.days}>
          <CountdownPart value={String(days)} unit={days === 1 ? "dzień" : "dni"} leading />
        </View>
      )}
      <CountdownPart value={String(hours)} unit="godz" leading />
      <Colon />
      <CountdownPart value={twoDigits(minutes)} unit="min" />
      <Colon />
      <CountdownPart value={twoDigits(seconds)} unit="sek" />
    </View>
  );
}

function NextEpisode({ estimate, now }: { estimate: NextEpisodeEstimate; now: number }) {
  const colors = useColors();
  if (isOverdue(estimate, now)) {
    return (
      <View style={[styles.next, { borderBottomColor: colors.line }]}>
        <Text variant="h2" accessibilityRole="header">
          Kacper jeszcze nie kliknął.
        </Text>
        <Text variant="meta" tone="ink2">
          Miało być o {estimate.typicalTime}. Palec już nad przyciskiem, chyba.
        </Text>
      </View>
    );
  }
  const slot = nextSlot(estimate, now);
  return (
    <View style={[styles.next, { borderBottomColor: colors.line }]}>
      <Text variant="h3" accessibilityRole="header">
        Kolejny odcinek za*
      </Text>
      <View style={styles.nextRow}>
        {slot !== null && <Countdown target={slot} now={now} />}
        <Text variant="meta" tone="ink2" style={styles.note}>
          *jak Kacper kliknie „Opublikuj”. {scheduleLabel(estimate)}
        </Text>
      </View>
    </View>
  );
}

function LatestTopics({ videoId }: { videoId: string }) {
  const data = useEpisode(videoId);
  const nav = useNav();
  if (!data || data.topics.length === 0) {
    return null;
  }
  return (
    <View style={styles.topics}>
      {data.topics.slice(0, LATEST_TOPICS).map((topic) => (
        <Pressable
          key={topic._id}
          onPress={() => nav.episode(videoId, topic.startSeconds)}
          accessibilityRole="link"
          style={({ pressed }) => [styles.timed, pressed && styles.pressed]}
        >
          <Text variant="meta" tone="ink2" tabular underline style={styles.time}>
            {formatTimestamp(topic.startSeconds)}
          </Text>
          <Text variant="meta" style={styles.topicTitle}>
            {topic.title}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function LatestEpisode({ latest, now }: { latest: NextEpisodeEstimate["latest"]; now: number }) {
  const nav = useNav();
  return (
    <View style={styles.latest}>
      <Text accessibilityRole="header">
        <Text weight="bold">Ostatni odcinek</Text>
        <Text variant="meta" tone="ink2">
          {"  "}
          {formatAgo(now - latest.publishedAt)}
        </Text>
      </Text>
      <Pressable onPress={() => nav.episode(latest.videoId)} accessibilityRole="link" style={styles.latestLink}>
        <Text variant="h3" underline>
          {latest.title}
        </Text>
      </Pressable>
      <LatestTopics videoId={latest.videoId} />
    </View>
  );
}

export function Schedule() {
  const estimate = useNextEpisodeEstimate();
  const now = useNow(1000);
  if (estimate === undefined) {
    return <View style={styles.loading} />;
  }
  if (estimate === null) {
    return null;
  }
  return (
    <>
      <NextEpisode estimate={estimate} now={now} />
      <LatestEpisode latest={estimate.latest} now={now} />
    </>
  );
}

const styles = StyleSheet.create({
  loading: { minHeight: 110 },
  next: { marginTop: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 4 },
  nextRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  note: { flex: 1 },
  countdown: { flexDirection: "row", alignItems: "flex-start", gap: 2 },
  part: { alignItems: "center" },
  leadingPart: { alignItems: "flex-end" },
  days: { marginRight: 12 },
  colon: { paddingHorizontal: 1 },
  latest: { paddingTop: 12 },
  latestLink: { marginTop: 4, minHeight: touchTarget, justifyContent: "center" },
  topics: { marginTop: 8 },
  timed: { flexDirection: "row", gap: 12, minHeight: touchTarget, alignItems: "center" },
  pressed: { opacity: 0.6 },
  time: { width: 52 },
  topicTitle: { flex: 1 },
});
