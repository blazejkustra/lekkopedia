import { useState, type ReactNode } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { gutter, useColors } from "@/theme";
import { Text } from "./Text";

type ScreenProps = { children: ReactNode; onRefresh?: () => void };

const REFRESH_SPIN_MS = 600;

export function Screen({ children, onRefresh }: ScreenProps) {
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    onRefresh?.();
    setTimeout(() => setRefreshing(false), REFRESH_SPIN_MS);
  };
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.panel} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export function Loading({ label = "wczytywanie…" }: { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.accent} />
      <Text tone="dim" size={14}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 48 },
  loading: { flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 24, justifyContent: "center" },
});
