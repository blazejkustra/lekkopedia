import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./Text";

type SectionProps = { title: string; action?: string; onAction?: () => void; children: ReactNode; first?: boolean };

export function Section({ title, action, onAction, children, first = false }: SectionProps) {
  return (
    <View style={first ? undefined : styles.section}>
      <View style={styles.head}>
        <Text weight="bold" size={20} accessibilityRole="header">
          {title}
        </Text>
        {action && (
          <Pressable onPress={onAction} hitSlop={8}>
            <Text tone="accent" size={14}>
              {action}
            </Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

/** The web's mono `.label` heading: "Tematy 12". */
export function Label({ children, count }: { children: string; count?: number }) {
  return (
    <View style={styles.label}>
      <Text mono size={12} tone="dim">
        {children}
      </Text>
      {count !== undefined && (
        <Text mono size={12}>
          {count}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 32 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8, gap: 12 },
  label: { flexDirection: "row", gap: 10, alignItems: "baseline", marginTop: 24, marginBottom: 8 },
});
