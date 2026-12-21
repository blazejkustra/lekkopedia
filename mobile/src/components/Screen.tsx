import { useState, type ReactNode } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { gutter, useColors } from "@/theme";
import { Text } from "./Text";

type ScreenProps = { children: ReactNode; onRefresh?: () => void; testID?: string };

const REFRESH_SPIN_MS = 600;

export function Screen({ children, onRefresh, testID }: ScreenProps) {
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    onRefresh?.();
    setTimeout(() => setRefreshing(false), REFRESH_SPIN_MS);
  };
  return (
    <ScrollView
      testID={testID}
      style={{ backgroundColor: colors.page }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.ink} colors={[colors.page]} progressBackgroundColor={colors.ink} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

export function Loading({ label = "wczytywanie…" }: { label?: string }) {
  const colors = useColors();
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.ink2} />
      <Text variant="meta" tone="ink2">
        {label}
      </Text>
    </View>
  );
}

export function Lead({ children }: { children: ReactNode }) {
  return <Text style={styles.lead}>{children}</Text>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 64 },
  loading: { flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 24 },
  lead: { marginBottom: 24 },
});
