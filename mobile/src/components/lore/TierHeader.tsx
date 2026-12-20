import { StyleSheet, View } from "react-native";
import { ListStart } from "@/components/Section";
import { Text } from "@/components/Text";
import { Tier } from "@/components/Tier";

export function TierHeader({ tier, count }: { tier: number; count: number }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header} accessibilityRole="header">
        <Tier tier={tier} variant="h2" />
        <Text variant="meta" tone="ink2">
          {count}
        </Text>
      </View>
      <ListStart />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 48 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
});
