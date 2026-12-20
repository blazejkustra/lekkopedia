import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { touchTarget } from "@/theme";
import { ROLE_OPTIONS, type RoleFilterValue } from "./roles";

type RoleFilterProps = { value: RoleFilterValue; onChange: (value: RoleFilterValue) => void };

export function RoleFilter({ value, onChange }: RoleFilterProps) {
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel="Rola">
      {ROLE_OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={styles.tab}
          >
            <Text weight="bold" tone={selected ? "ink" : "ink2"} underline={selected}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", columnGap: 20 },
  tab: { minHeight: touchTarget, justifyContent: "center" },
});
