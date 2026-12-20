import { StyleSheet, View } from "react-native";
import { ListStart } from "@/components/Section";
import { Text } from "@/components/Text";

export function YearHeader({ year, count }: { year: string; count: number }) {
  return (
    <View style={styles.wrap}>
      <Text variant="h3" accessibilityRole="header" style={styles.title}>
        {year}
        <Text variant="meta" weight="regular" tone="ink2">
          {"  "}
          {count}
        </Text>
      </Text>
      <ListStart />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 32 },
  title: { marginBottom: 8 },
});
