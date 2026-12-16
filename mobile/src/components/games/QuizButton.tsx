import type { SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/Text";
import { useColors } from "@/theme";

type QuizButtonProps = { label: string; onPress: () => void; icon?: SFSymbol; accessibilityLabel?: string };

export function QuizButton({ label, onPress, icon, accessibilityLabel }: QuizButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.button, { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 }]}
    >
      {icon && <SymbolView name={icon} tintColor={colors.accentInk} size={18} weight="semibold" />}
      <Text weight="semibold" size={17} style={{ color: colors.accentInk }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minHeight: 52,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderCurve: "continuous",
    paddingHorizontal: 18,
  },
});
