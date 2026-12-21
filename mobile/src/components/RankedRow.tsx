import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { formatNumber } from "@/lib/format";
import { touchTarget, useColors } from "@/theme";
import { Text } from "./Text";

type RankedRowProps = {
  place?: number;
  title: string;
  count: number;
  share: number | null;
  countLabel: string;
  onPress: () => void;
  children?: ReactNode;
};

export function RankedRow({ place, title, count, share, countLabel, onPress, children }: RankedRowProps) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityHint={countLabel} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {place !== undefined && (
        <Text tone="ink2" tabular style={styles.place}>
          {place}
        </Text>
      )}
      <View style={styles.body}>
        <Text variant="h3" underline>
          {title}
        </Text>
        {children}
        {share !== null && <View style={[styles.bar, { backgroundColor: colors.ink, width: `${Math.max(share * 100, 1)}%` }]} />}
      </View>
      <Text tabular style={styles.count}>
        {formatNumber(count)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "baseline", gap: 16, paddingVertical: 12, minHeight: touchTarget },
  pressed: { opacity: 0.6 },
  place: { width: 28 },
  body: { flex: 1, gap: 4 },
  bar: { height: 4, marginTop: 4 },
  count: { textAlign: "right" },
});
