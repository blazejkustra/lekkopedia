import { Stack } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { PersonRow } from "@/components/people/PersonRow";
import { RoleFilter } from "@/components/people/RoleFilter";
import { matchesQuery, matchesRole, type RoleFilterValue } from "@/components/people/roles";
import { Loading } from "@/components/Screen";
import { Text } from "@/components/Text";
import { usePeopleList } from "@/data/content";
import type { Person } from "@/data/types";
import { useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

function maxGuestCount(people: Person[]) {
  return Math.max(1, ...people.filter((person) => person.role !== "host").map((person) => person.episodeCount));
}

export default function PeopleIndex() {
  const people = usePeopleList();
  const nav = useNav();
  const colors = useColors();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<RoleFilterValue>("all");
  const visible = useMemo(
    () => (people ?? []).filter((person) => matchesRole(person, role) && matchesQuery(person, query)),
    [people, role, query],
  );
  const max = maxGuestCount(visible);

  const header = (
    <View style={[styles.header, { borderBottomColor: colors.line }]}>
      <Text size={17} tone="soft">
        Kto pada w odcinkach najczęściej. Liczymy odcinki, w których ktoś się pojawia albo jest wspominany.
      </Text>
      <RoleFilter value={role} onChange={setRole} />
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Ludzie",
          headerLargeTitle: true,
          headerSearchBarOptions: {
            placeholder: "Szukaj osoby",
            autoCapitalize: "none",
            hideWhenScrolling: false,
            placement: "stacked",
            onChangeText: (event) => setQuery(event.nativeEvent.text),
            onCancelButtonPress: () => setQuery(""),
          },
        }}
      />
      <FlatList
        data={visible}
        keyExtractor={(person) => person.slug}
        renderItem={({ item }) => (
          <PersonRow
            person={item}
            barRatio={item.role === "host" ? null : item.episodeCount / max}
            onPress={() => nav.person(item.slug)}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={people ? <ChlopaNieMa title="Takiego chłopa nie ma." /> : <Loading />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.content}
        initialNumToRender={20}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 48 },
  header: { gap: 16, paddingTop: 8, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
