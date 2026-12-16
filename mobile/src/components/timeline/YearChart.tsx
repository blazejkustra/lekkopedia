import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { GameEpisode } from "@/data/types";
import { episodesLabel } from "@/lib/format";
import { useColors } from "@/theme";

const CHART_HEIGHT = 150;
const COUNT_LABEL_HEIGHT = 14;

function countByYear(episodes: GameEpisode[]) {
  const counts = new Map<number, number>();
  for (const episode of episodes) {
    const year = Number(episode.date?.slice(0, 4));
    if (year) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => a[0] - b[0]);
}

function YearColumn({ year, count, max }: { year: number; count: number; max: number }) {
  const colors = useColors();
  return (
    <View style={styles.column} accessible accessibilityLabel={`${year}: ${episodesLabel(count)}`}>
      <Text mono size={9} tone="dim" style={styles.count}>
        {count}
      </Text>
      <View style={[styles.bar, { backgroundColor: colors.accent, height: (count / max) * (CHART_HEIGHT - COUNT_LABEL_HEIGHT) }]} />
      <Text mono size={10} tone="dim" style={styles.year}>
        {String(year).slice(2)}
      </Text>
    </View>
  );
}

export function YearChart({ episodes }: { episodes: GameEpisode[] }) {
  const colors = useColors();
  const years = useMemo(() => countByYear(episodes), [episodes]);
  const max = Math.max(1, ...years.map(([, count]) => count));
  return (
    <View style={styles.wrap} accessibilityLabel="Odcinki w kolejnych latach">
      <View style={[styles.chart, { borderBottomColor: colors.line }]}>
        {years.map(([year, count]) => (
          <YearColumn key={year} year={year} count={count} max={max} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 36 },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: CHART_HEIGHT, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, height: "100%", justifyContent: "flex-end", alignItems: "center" },
  count: { lineHeight: 12, marginBottom: 2 },
  bar: { width: "100%", minHeight: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  year: { position: "absolute", bottom: -18, lineHeight: 14 },
});
