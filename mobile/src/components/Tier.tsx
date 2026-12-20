import { StyleSheet, View } from "react-native";
import { tierName } from "@/lib/lore";
import { useColors, type TypeRole } from "@/theme";
import { CaptionBox } from "./Caption";
import { Text } from "./Text";

export function Tier({ tier, variant = "meta" }: { tier: number; variant?: TypeRole }) {
  const colors = useColors();
  const name = tierName(tier);
  if (tier === 5 || tier === 4) {
    return (
      <CaptionBox variant={variant} tone={tier === 5 ? "yellow" : "white"} style={styles.caption}>
        {name}
      </CaptionBox>
    );
  }
  if (tier === 3) {
    return (
      <View style={[styles.outline, { borderColor: colors.ink }]}>
        <Text variant={variant} weight="bold">
          {name}
        </Text>
      </View>
    );
  }
  return (
    <Text variant={variant} tone="ink2">
      {name}
    </Text>
  );
}

const styles = StyleSheet.create({
  caption: { paddingVertical: 0, paddingHorizontal: 5 },
  outline: { alignSelf: "flex-start", borderWidth: 1.5, paddingHorizontal: 5 },
});
