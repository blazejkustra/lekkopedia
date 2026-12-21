import { Pressable, StyleSheet, View } from "react-native";
import { Caption } from "@/components/Caption";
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
        <View key={year} style={[styles.spark, { height: `${(count / max) * 100}%`, backgroundColor: colors.ink }]} />
      ))}
    </View>
  );
}

type CounterPhraseRowProps = { item: PhraseStat; selected: boolean; onPress: () => void };

export function CounterPhraseRow({ item, selected, onPress }: CounterPhraseRowProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} style={styles.row}>
      {({ pressed }) => (
        <>
          <View style={styles.head}>
            <Text variant="h3" underline={pressed && !selected} style={styles.phrase}>
              {selected ? <Caption>{item.phrase}</Caption> : `„${item.phrase}”`}
            </Text>
            <Text tabular>{formatNumber(item.count)}</Text>
          </View>
          <Text variant="meta" tone="ink2">
            {episodesLabel(item.episodeCount)}
          </Text>
          <Sparkline byYear={item.byYear} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 12, gap: 4 },
  head: { flexDirection: "row", gap: 16, alignItems: "baseline" },
  phrase: { flex: 1 },
  sparkline: { flexDirection: "row", alignItems: "flex-end", gap: 2, height: 24, marginTop: 4 },
  spark: { flex: 1, minHeight: 1 },
});
