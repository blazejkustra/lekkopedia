import { Stack } from "expo-router";
import { useMemo } from "react";
import { StyleSheet } from "react-native";
import { countByYear, YearChart } from "@/components/charts/YearChart";
import { Lead, Loading, Screen } from "@/components/Screen";
import { Rows } from "@/components/Section";
import { TimelineEventRow } from "@/components/timeline/TimelineEventRow";
import { useGamePool, useTimeline } from "@/data/content";
import type { GameEpisode } from "@/data/types";

const FIRST_YEAR = 2011;

function EpisodesChart({ episodes }: { episodes: GameEpisode[] }) {
  const counts = useMemo(() => countByYear(episodes.map((episode) => episode.date)), [episodes]);
  return <YearChart counts={counts} from={FIRST_YEAR} label="Odcinki w archiwum w kolejnych latach" />;
}

export default function Timeline() {
  const events = useTimeline();
  const pool = useGamePool();
  return (
    <Screen testID="timeline-screen">
      <Stack.Screen options={{ title: "Historia kanału", headerLargeTitle: true }} />
      <Lead>Od „Dzień dobry” w lutym 2011 do wczorajszego odcinka. Słupki to liczba odcinków w archiwum w danym roku.</Lead>
      {pool && <EpisodesChart episodes={pool} />}
      {events === undefined ? (
        <Loading />
      ) : (
        <Rows style={styles.timeline}>
          {events.map((event) => (
            <TimelineEventRow key={`${event.date}-${event.title}`} event={event} />
          ))}
        </Rows>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  timeline: { marginTop: 48 },
});
