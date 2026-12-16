import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useColors } from "@/theme";

type RankingRowProps = { place: number; name: string; count: number; max: number; onPress: () => void };

export function RankingRow({ place, name, count, max, onPress }: RankingRowProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text mono tone="dim" style={styles.place}>
        {place}
      </Text>
      <View style={styles.body}>
        <View style={styles.line}>
          <Text weight="semibold" style={styles.name}>
            {name}
          </Text>
          <Text mono>{count}</Text>
        </View>
        <View style={[styles.bar, { backgroundColor: colors.accent, width: `${(count / max) * 100}%` }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, paddingTop: 10, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  place: { width: 32 },
  body: { flex: 1, gap: 6 },
  line: { flexDirection: "row", gap: 8, alignItems: "baseline" },
  name: { flex: 1 },
  bar: { height: 3, borderRadius: 2 },
});
