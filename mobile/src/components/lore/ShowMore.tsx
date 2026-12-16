import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { useColors } from "@/theme";

export function ShowMore({ total, onPress }: { total: number; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, { borderColor: pressed ? colors.accent : colors.line }]}
    >
      <Text size={14}>Pokaż wszystkie ({total})</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
  },
});
