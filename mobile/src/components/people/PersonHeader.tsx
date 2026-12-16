import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import type { Person } from "@/data/types";
import { episodesLabel, formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { ROLE_LABELS } from "./roles";

function leadLabel(person: Person) {
  const parts = [ROLE_LABELS[person.role], episodesLabel(person.episodeCount)];
  if (person.firstDate && person.lastDate) {
    parts.push(`od ${formatDate(person.firstDate)} do ${formatDate(person.lastDate)}`);
  }
  return `${parts.join(", ")}.`;
}

type PersonHeaderProps = { person: Person; shownCount: number };

export function PersonHeader({ person, shownCount }: PersonHeaderProps) {
  const nav = useNav();
  const shownAll = shownCount === person.episodeCount;
  return (
    <View style={styles.header}>
      <Text size={17} tone="soft">
        {leadLabel(person)}
      </Text>
      {person.description ? <Text size={16}>{person.description}</Text> : null}
      <Pressable onPress={() => nav.search(person.name)} hitSlop={8} accessibilityRole="link" style={styles.link}>
        <Text tone="accent" weight="semibold" size={16}>
          Szukaj momentów z tą osobą
        </Text>
      </Pressable>
      {!shownAll && (
        <Text size={14} tone="dim">
          Pokazujemy pierwszy odcinek i ostatnie {shownCount - 1}.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: 10, paddingTop: 8, paddingBottom: 8 },
  link: { alignSelf: "flex-start", minHeight: 32, justifyContent: "center" },
});
