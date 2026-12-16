import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { Person } from "@/data/types";
import { episodesLabel } from "@/lib/format";
import { useColors } from "@/theme";
import { ROLE_LABELS, yearsLabel } from "./roles";

type PersonRowProps = { person: Person; barRatio: number | null; onPress: () => void };

export function PersonRow({ person, barRatio, onPress }: PersonRowProps) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
      accessibilityRole="link"
    >
      <Text weight="semibold" size={16}>
        {person.name}
      </Text>
      <Text size={13} tone="dim">
        {ROLE_LABELS[person.role]} · {episodesLabel(person.episodeCount)} · {yearsLabel(person)}
      </Text>
      {person.description ? (
        <Text size={14} tone="soft" numberOfLines={2}>
          {person.description}
        </Text>
      ) : null}
      {barRatio !== null && (
        <View style={[styles.bar, { backgroundColor: colors.accent, width: `${Math.max(barRatio * 100, 1)}%` }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingTop: 10, paddingBottom: 13, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  bar: { position: "absolute", left: 0, bottom: 4, height: 3, borderRadius: 2, opacity: 0.8 },
});
