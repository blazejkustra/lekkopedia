import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Children, Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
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
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.line : colors.panel, opacity: disabled ? 0.5 : 1 }]}
    >
      {icon && <SymbolView name={icon} tintColor={colors.accent} size={22} style={styles.icon} />}
      <View style={styles.body}>
        <Text size={17}>{title}</Text>
        {subtitle && (
          <Text size={13} tone="dim">
            {subtitle}
          </Text>
        )}
      </View>
      {trailing && (
        <Text mono size={13} tone="dim">
          {trailing}
        </Text>
      )}
      {onPress && !disabled && <SymbolView name="chevron.right" tintColor={colors.dim} size={14} />}
    </Pressable>
  );
}

export function GroupedList({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  const colors = useColors();
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      {header && (
        <Text size={13} tone="dim" style={styles.header}>
          {header}
        </Text>
      )}
      <View style={[styles.card, { backgroundColor: colors.panel }]}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={[styles.separator, { backgroundColor: colors.line }]} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && (
        <Text size={13} tone="dim" style={styles.footer}>
          {footer}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginTop: 24 },
  header: { marginHorizontal: 16, marginBottom: 6 },
  footer: { marginHorizontal: 16, marginTop: 6 },
  card: { borderRadius: 14, borderCurve: "continuous", overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 52 },
  icon: { width: 26, height: 26 },
  body: { flex: 1, gap: 1 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 54 },
});
