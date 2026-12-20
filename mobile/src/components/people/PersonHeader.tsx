import { StyleSheet, View } from "react-native";
import { TextLink } from "@/components/Button";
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
      <Text>{leadLabel(person)}</Text>
      {person.description ? <Text>{person.description}</Text> : null}
      <TextLink label="Szukaj momentów z tą osobą" onPress={() => nav.search(person.name)} />
      {!shownAll && (
        <Text variant="meta" tone="ink2">
          Pokazujemy pierwszy odcinek i ostatnie {shownCount - 1}.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: 12, paddingTop: 8 },
});
