import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { PhraseStat } from "@/data/types";
import { episodesLabel, formatNumber } from "@/lib/format";
import { useColors } from "@/theme";
import { fillYears, maxCount } from "./CounterYears";

function Sparkline({ byYear }: { byYear: PhraseStat["byYear"] }) {
  const colors = useColors();
  const years = fillYears(byYear);
  const max = maxCount(years);
  return (
    <View style={styles.sparkline} importantForAccessibility="no-hide-descendants">
      {years.map(({ year, count }) => (
        <View key={year} style={[styles.spark, { height: `${(count / max) * 100}%`, backgroundColor: colors.accent }]} />
      ))}
    </View>
  );
}

export function CounterPhraseRow({ item, onPress }: { item: PhraseStat; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, backgroundColor: pressed ? colors.panel : "transparent" }]}
    >
      <View style={styles.head}>
        <Text weight="semibold" style={styles.phrase}>
          „{item.phrase}”
        </Text>
        <Text mono weight="semibold">
          {formatNumber(item.count)}
        </Text>
      </View>
      <Text size={13} tone="dim">
        {episodesLabel(item.episodeCount)}
      </Text>
      <Sparkline byYear={item.byYear} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 12, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: "row", gap: 12, alignItems: "baseline" },
  phrase: { flex: 1 },
  sparkline: { flexDirection: "row", alignItems: "flex-end", gap: 2, height: 22, marginTop: 4 },
  spark: { flex: 1, minHeight: 1, borderRadius: 1, opacity: 0.85 },
});
