import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Text } from "./Text";

export function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={{ top: 8, bottom: 8 }} style={[styles.chip, { backgroundColor: colors.caption }]}>
      {({ pressed }) => (
        <Text variant="meta" weight="bold" style={{ color: pressed ? colors.yellow : colors.captionInk }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 8, paddingVertical: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
