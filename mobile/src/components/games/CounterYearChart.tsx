import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { PhraseStat } from "@/data/types";
import { useColors } from "@/theme";
import { fillYears, maxCount } from "./CounterYears";

const CHART_HEIGHT = 120;

export function CounterYearChart({ byYear }: { byYear: PhraseStat["byYear"] }) {
  const colors = useColors();
  const years = fillYears(byYear);
  const max = maxCount(years);
  return (
    <View accessibilityRole="image" accessibilityLabel="Ile razy padło w kolejnych latach" style={styles.chart}>
      <View style={[styles.plot, { borderBottomColor: colors.line }]}>
        {years.map(({ year, count }) => (
          <View key={year} style={styles.column}>
            <Text mono size={9} tone="dim" style={styles.value}>
              {count || ""}
            </Text>
            <View style={[styles.bar, { height: `${(count / max) * 100}%`, backgroundColor: colors.accent }]} />
          </View>
        ))}
      </View>
      <View style={styles.axis}>
        {years.map(({ year }) => (
          <Text key={year} mono size={10} tone="dim" style={styles.year}>
            {String(year).slice(2)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { marginTop: 16 },
  plot: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: CHART_HEIGHT, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, height: "100%", justifyContent: "flex-end", alignItems: "center" },
  value: { lineHeight: 12, marginBottom: 2 },
  bar: { width: "100%", minHeight: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  axis: { flexDirection: "row", gap: 3, marginTop: 4 },
  year: { flex: 1, textAlign: "center", lineHeight: 14 },
});
