import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Tier } from "@/components/Tier";
import { useColors } from "@/theme";

export function TierHeader({ tier, count }: { tier: number; count: number }) {
  const colors = useColors();
  return (
    <View style={[styles.header, { backgroundColor: colors.bg, borderBottomColor: colors.line }]} accessibilityRole="header">
      <Tier tier={tier} />
      <Text mono size={12} tone="dim">
        {count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 20,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
