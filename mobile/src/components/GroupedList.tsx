import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Children, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Rows } from "./Section";
import { Text } from "./Text";

type RowProps = {
  title: string;
  subtitle?: string;
  icon?: SymbolViewProps["name"];
  onPress?: () => void;
  disabled?: boolean;
  trailing?: string;
};

export function GroupedRow({ title, subtitle, icon, onPress, disabled = false, trailing }: RowProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.row, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      {icon && <SymbolView name={icon} tintColor={colors.ink} size={22} style={styles.icon} />}
      <View style={styles.body}>
        <Text variant="h3" weight="regular">
          {title}
        </Text>
        {subtitle && (
          <Text variant="meta" tone="ink2">
            {subtitle}
          </Text>
        )}
      </View>
      {trailing && (
        <Text variant="meta" tone="ink2">
          {trailing}
        </Text>
      )}
      {onPress && !disabled && <SymbolView name={{ ios: "chevron.right", android: "chevron_right" }} tintColor={colors.ink2} size={14} />}
    </Pressable>
  );
}

export function GroupedList({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      {header && (
        <Text variant="h2" accessibilityRole="header" style={styles.header}>
          {header}
        </Text>
      )}
      <Rows>{Children.toArray(children)}</Rows>
      {footer && (
        <Text variant="meta" tone="ink2" style={styles.footer}>
          {footer}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 32 },
  header: { marginBottom: 12 },
  footer: { marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, minHeight: 56 },
  icon: { width: 26, height: 26 },
  body: { flex: 1, gap: 2 },
});
