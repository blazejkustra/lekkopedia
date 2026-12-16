import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";
import { useColors } from "@/theme";
import { Text } from "./Text";

type Option<T> = { value: T; label: string };

type SegmentedProps<T> = { options: Option<T>[]; value: T; onChange: (value: T) => void };

export function Segmented<T>({ options, value, onChange }: SegmentedProps<T>) {
  const colors = useColors();
  const select = (next: T) => {
    if (next !== value) {
      Haptics.selectionAsync();
      onChange(next);
    }
  };
  return (
    <View style={[styles.track, { backgroundColor: colors.panel, borderColor: colors.line }]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.label}
            onPress={() => select(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && { backgroundColor: colors.accent }]}
          >
            <Text size={14} weight={selected ? "semibold" : "regular"} numberOfLines={1} style={selected ? { color: colors.accentInk } : undefined}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, padding: 2, gap: 2 },
  segment: { flex: 1, alignItems: "center", paddingVertical: 7, paddingHorizontal: 8, borderRadius: 8, borderCurve: "continuous" },
});
