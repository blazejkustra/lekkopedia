import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { TimelineEventRow } from "@/components/timeline/TimelineEventRow";
import { YearChart } from "@/components/timeline/YearChart";
import { useGamePool, useTimeline } from "@/data/content";

export default function Timeline() {
  const events = useTimeline();
  const pool = useGamePool();
  return (
    <Screen>
      <Stack.Screen options={{ title: "Historia kanału", headerLargeTitle: true }} />
      <Text size={17} tone="soft" style={styles.lead}>
        Od „Dzień dobry” w lutym 2011 do wczorajszego odcinka. Słupki to liczba odcinków w archiwum w danym roku.
      </Text>
      {pool && <YearChart episodes={pool} />}
      {events === undefined ? (
        <Loading />
      ) : (
        <View>
          {events.map((event, index) => (
            <TimelineEventRow
              key={`${event.date}-${event.title}`}
              event={event}
              isFirst={index === 0}
              isLast={index === events.length - 1}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { marginTop: 8, marginBottom: 12 },
});
