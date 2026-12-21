import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { formatNumber, yearOf } from "@/lib/format";
import { useColors } from "@/theme";

const MIN_SHARE = 0.01;

export function countByYear(dates: (string | undefined)[]) {
  const counts = new Map<number, number>();
  for (const date of dates) {
    const year = yearOf(date);
    if (year) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  return counts;
}

function yearRange(from: number, to: number) {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

function share(count: number, max: number) {
  return count === 0 ? 0 : Math.max(MIN_SHARE, count / max);
}

type YearChartProps = { counts: Map<number, number>; from: number; to?: number; label: string };

export function YearChart({ counts, from, to = new Date().getFullYear(), label }: YearChartProps) {
  const colors = useColors();
  const max = Math.max(1, ...counts.values());
  return (
    <View style={styles.chart} accessibilityLabel={label}>
      {yearRange(from, to).map((year) => {
        const count = counts.get(year) ?? 0;
        return (
          <View key={year} style={styles.row} accessible accessibilityLabel={`${year}: ${count}`}>
            <Text variant="meta" tone="ink2" style={styles.year}>
              {year}
            </Text>
            <View style={styles.track}>
              <View style={{ width: `${share(count, max) * 100}%`, backgroundColor: colors.ink, height: 12 }} />
            </View>
            <Text variant="meta" style={styles.count}>
              {count > 0 ? formatNumber(count) : ""}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  year: { width: 40 },
  track: { flex: 1 },
  count: { width: 48, textAlign: "right" },
});
