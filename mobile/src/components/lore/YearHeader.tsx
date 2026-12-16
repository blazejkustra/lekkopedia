import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { useColors } from "@/theme";

export function YearHeader({ year }: { year: string }) {
  const colors = useColors();
  return (
    <View style={[styles.header, { backgroundColor: colors.bg, borderBottomColor: colors.line }]} accessibilityRole="header">
      <Text mono size={17} tone="dim">
        {year}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 16, paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth },
});
