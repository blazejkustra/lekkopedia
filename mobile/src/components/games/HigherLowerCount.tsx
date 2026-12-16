import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Easing, useAnimatedReaction, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Text } from "@/components/Text";
import { formatNumber } from "@/lib/format";

const COUNT_UP_MS = 900;

export function viewsLabel(count: number) {
  return `około ${formatNumber(count)} wyświetleń`;
}

function useCountUp(target: number) {
  const progress = useSharedValue(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    progress.set(withTiming(target, { duration: COUNT_UP_MS, easing: Easing.out(Easing.cubic) }));
  }, [progress, target]);
  useAnimatedReaction(
    () => Math.round(progress.get()),
    (current, previous) => {
      if (current !== previous) {
        scheduleOnRN(setShown, current);
      }
    },
  );
  return shown;
}

function CountLines({ value, accessibilityLabel }: { value: string; accessibilityLabel: string }) {
  return (
    <View style={styles.value} accessible accessibilityLabel={accessibilityLabel}>
      <Text size={13} tone="dim">
        około
      </Text>
      <Text mono weight="bold" size={22} tone="accent" style={styles.number}>
        {value}
      </Text>
      <Text size={13} tone="dim">
        wyświetleń
      </Text>
    </View>
  );
}

function AnimatedCount({ count }: { count: number }) {
  const shown = useCountUp(count);
  return <CountLines value={formatNumber(shown)} accessibilityLabel={viewsLabel(count)} />;
}

export type CountState = "known" | "hidden" | "revealed";

export function HigherLowerCount({ count, state }: { count: number; state: CountState }) {
  if (state === "hidden") {
    return (
      <View style={styles.value} accessible accessibilityLabel="Ukryta liczba wyświetleń">
        <Text mono weight="bold" size={40} tone="dim" style={styles.hidden}>
          ?
        </Text>
      </View>
    );
  }
  if (state === "revealed") {
    return <AnimatedCount count={count} />;
  }
  return <CountLines value={formatNumber(count)} accessibilityLabel={viewsLabel(count)} />;
}

const styles = StyleSheet.create({
  value: { minHeight: 76, justifyContent: "center" },
  number: { lineHeight: 28, fontVariant: ["tabular-nums"] },
  hidden: { lineHeight: 48 },
});
