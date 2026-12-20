import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { touchTarget, useColors } from "@/theme";
import { Text } from "./Text";

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary";
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({ label, onPress, kind = "primary", disabled = false, accessibilityLabel, style, testID }: ButtonProps) {
  const colors = useColors();
  const primary = kind === "primary";
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={[styles.button, { borderColor: colors.ink, backgroundColor: primary ? colors.ink : "transparent", opacity: disabled ? 0.4 : 1 }, style]}
    >
      {({ pressed }) => (
        <Text weight="bold" underline={pressed} style={{ color: primary ? colors.page : colors.ink }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function TextLink({ label, onPress, variant = "body", tone }: { label: string; onPress: () => void; variant?: "body" | "meta"; tone?: "ink" | "ink2" }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={{ top: 12, bottom: 12 }} style={styles.link}>
      <Text variant={variant} tone={tone} underline>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: touchTarget, borderWidth: 2, paddingHorizontal: 24, alignItems: "center", justifyContent: "center" },
  link: { alignSelf: "flex-start" },
});
