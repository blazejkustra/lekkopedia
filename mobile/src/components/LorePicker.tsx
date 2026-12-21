import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLoreList } from "@/data/lore";
import type { LoreEntry } from "@/data/types";
import { foldForSearch } from "@/lib/excerpt";
import { TextLink } from "./Button";
import { Chip, Chips } from "./Chip";
import { Field } from "./Field";
import { Text } from "./Text";

const MAX_MATCHES = 6;

function matches(entries: LoreEntry[] | undefined, query: string) {
  const folded = foldForSearch(query.trim());
  if (!entries || !folded) {
    return [];
  }
  return entries.filter((entry) => foldForSearch(entry.name).includes(folded)).slice(0, MAX_MATCHES);
}

type LorePickerProps = { selected: LoreEntry | null; onSelect: (entry: LoreEntry | null) => void };

export function LorePicker({ selected, onSelect }: LorePickerProps) {
  const entries = useLoreList("joke");
  const [query, setQuery] = useState("");

  const select = (entry: LoreEntry) => {
    onSelect(entry);
    setQuery("");
  };

  if (selected) {
    return (
      <View style={styles.selected}>
        <Text weight="bold">Hasło z Lekkopedii</Text>
        <Text>{selected.name}</Text>
        <TextLink label="Usuń hasło" onPress={() => onSelect(null)} variant="meta" tone="ink2" />
      </View>
    );
  }
  return (
    <View style={styles.picker}>
      <Field label="Hasło z Lekkopedii" optional value={query} onChange={setQuery} placeholder="wpisz, żeby wyszukać" maxLength={60} />
      <Chips>
        {matches(entries, query).map((entry) => (
          <Chip key={entry.slug} label={entry.name} onPress={() => select(entry)} />
        ))}
      </Chips>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 12 },
  selected: { gap: 4 },
});
