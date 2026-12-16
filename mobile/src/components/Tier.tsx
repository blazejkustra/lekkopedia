import { StyleSheet, View } from "react-native";
import { tierName } from "@/lib/lore";
import { useColors } from "@/theme";
import { Text } from "./Text";

export function Tier({ tier }: { tier: number }) {
  const colors = useColors();
  const filled = tier === 5;
  const outlined = tier === 4;
  const container = {
    backgroundColor: filled ? colors.accent : tier === 3 ? colors.panel : "transparent",
    borderColor: filled || outlined ? colors.accent : colors.line,
  };
  const color = filled ? colors.accentInk : outlined ? colors.accent : colors.textSoft;
  return (
    <View style={[styles.tier, container]}>
      <Text weight="semibold" size={12} style={{ color, lineHeight: 16 }}>
        {tierName(tier)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tier: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2, alignSelf: "flex-start" },
});
