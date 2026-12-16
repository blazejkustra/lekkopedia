import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { LoreOccurrence } from "@/data/types";
import { yearOf } from "@/lib/format";
import { fonts, useColors } from "@/theme";

const FIRST_YEAR = 2011;

function countByYear(occurrences: LoreOccurrence[]) {
  const counts = new Map<number, number>();
  for (const occurrence of occurrences) {
    const year = yearOf(occurrence.episode.date);
    if (year !== null) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return counts;
}

export function YearBars({ occurrences }: { occurrences: LoreOccurrence[] }) {
  const colors = useColors();
  const counts = countByYear(occurrences);
  const years = Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
  const max = Math.max(1, ...counts.values());
  return (
    <View style={styles.bars} accessibilityLabel="Wystąpienia w kolejnych latach">
      {years.map((year) => (
        <View key={year} style={styles.column}>
          <View style={styles.track}>
            <View style={[styles.bar, { backgroundColor: colors.accent, height: `${((counts.get(year) ?? 0) / max) * 100}%` }]} />
          </View>
          <Text size={9} tone="dim" style={styles.year}>
            {String(year).slice(2)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: "row", gap: 2, height: 64, marginTop: 20, marginBottom: 4 },
  column: { flex: 1, alignItems: "center" },
  track: { flex: 1, width: "100%", justifyContent: "flex-end" },
  bar: { width: "100%", minHeight: 1, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  year: { fontFamily: fonts.mono, lineHeight: 12, marginTop: 2 },
});
