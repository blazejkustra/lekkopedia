import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { touchTarget } from "@/theme";

export function ShowMore({ total, onPress }: { total: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text underline>Pokaż wszystkie ({total})</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: "flex-start", minHeight: touchTarget, justifyContent: "center", marginTop: 4 },
  pressed: { opacity: 0.6 },
});
