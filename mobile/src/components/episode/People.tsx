import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { usePeopleList } from "@/data/content";
import { useNav } from "@/lib/nav";

type PersonLike = { slug: string; name: string; aliases: string[] };

function slugsByName(people: PersonLike[] | undefined) {
  const map = new Map<string, string>();
  for (const person of people ?? []) {
    for (const name of [person.name, ...person.aliases]) {
      map.set(name.toLowerCase(), person.slug);
    }
  }
  return map;
}

export function People({ names }: { names: string[] }) {
  const people = usePeopleList();
  const nav = useNav();
  const slugs = useMemo(() => slugsByName(people), [people]);
  if (names.length === 0) {
    return null;
  }
  return (
    <View style={styles.row}>
      <Text size={14} tone="dim">
        Ludzie:
      </Text>
      {names.map((name, index) => {
        const slug = slugs.get(name.toLowerCase());
        const separator = index < names.length - 1 ? "," : "";
        if (!slug) {
          return (
            <Text key={name} size={14} tone="soft">
              {name}
              {separator}
            </Text>
          );
        }
        return (
          <Pressable key={name} onPress={() => nav.person(slug)} accessibilityRole="link" hitSlop={{ top: 10, bottom: 10 }}>
            <Text size={14}>
              <Text size={14} weight="semibold" tone="accent">
                {name}
              </Text>
              {separator}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 6, rowGap: 4 },
});
