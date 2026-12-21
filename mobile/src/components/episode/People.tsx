import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { usePeopleList } from "@/data/content";
import { useNav } from "@/lib/nav";
import { touchTarget } from "@/theme";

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
      <Text variant="meta" tone="ink2">
        Ludzie
      </Text>
      {names.map((name) => {
        const slug = slugs.get(name.toLowerCase());
        if (!slug) {
          return (
            <View key={name} style={styles.name}>
              <Text>{name}</Text>
            </View>
          );
        }
        return (
          <Pressable key={name} onPress={() => nav.person(slug)} accessibilityRole="link" style={styles.name}>
            <Text underline>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16 },
  name: { minHeight: touchTarget, justifyContent: "center" },
});
