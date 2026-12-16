import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Text } from "./Text";

export function Chip({ label, onPress, selected = false }: { label: string; onPress?: () => void; selected?: boolean }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.chip,
        { borderColor: selected || pressed ? colors.accent : colors.line, backgroundColor: selected ? colors.accent : "transparent" },
      ]}
    >
      <Text size={14} weight={selected ? "semibold" : "regular"} style={selected ? { color: colors.accentInk } : undefined}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chips({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
