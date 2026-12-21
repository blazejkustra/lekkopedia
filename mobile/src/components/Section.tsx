import { Children, Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useColors } from "@/theme";
import { Text } from "./Text";

type SectionProps = { title: string; count?: number; action?: string; onAction?: () => void; children: ReactNode; first?: boolean };

export function Section({ title, count, action, onAction, children, first = false }: SectionProps) {
  return (
    <View style={first ? undefined : styles.section}>
      <SectionHead title={title} count={count} action={action} onAction={onAction} />
      {children}
    </View>
  );
}

export function SectionHead({ title, count, action, onAction, variant = "h2" }: Omit<SectionProps, "children" | "first"> & { variant?: "h2" | "h3" }) {
  return (
    <View style={styles.head}>
      <Text variant={variant} accessibilityRole="header" style={styles.title}>
        {title}
        {count !== undefined && (
          <Text variant="meta" weight="regular" tone="ink2">
            {"  "}
            {count}
          </Text>
        )}
      </Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }} accessibilityRole="link">
          <Text variant="meta" underline>
            {action}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function Rows({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const rows = Children.toArray(children);
  return (
    <View style={[{ borderTopWidth: 2, borderTopColor: colors.ink }, style]}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <View style={[styles.separator, { backgroundColor: colors.line }]} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

export function ListStart({ style }: { style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return <View style={[styles.start, { backgroundColor: colors.ink }, style]} />;
}

export function RowSeparator() {
  const colors = useColors();
  return <View style={[styles.separator, { backgroundColor: colors.line }]} />;
}

const styles = StyleSheet.create({
  section: { marginTop: 48 },
  head: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 16, rowGap: 4, marginBottom: 12 },
  title: { flexShrink: 1 },
  separator: { height: 1 },
  start: { height: 2 },
});
