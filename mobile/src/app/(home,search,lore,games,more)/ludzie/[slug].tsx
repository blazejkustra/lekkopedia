import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { Pressable, SectionList, StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { EpisodeRow } from "@/components/EpisodeRow";
import { PersonHeader } from "@/components/people/PersonHeader";
import { Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { usePerson } from "@/data/content";
import type { Appearance } from "@/data/types";
import { formatTimestamp } from "@/lib/format";
import { paths, useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

type YearSection = { title: string; data: Appearance[] };

function groupByYear(appearances: Appearance[]): YearSection[] {
  const years = new Map<string, Appearance[]>();
  for (const appearance of appearances) {
    const year = appearance.episode.date?.slice(0, 4) ?? "?";
    years.set(year, [...(years.get(year) ?? []), appearance]);
  }
  return [...years.entries()].map(([title, data]) => ({ title, data }));
}

function NotFound() {
  const nav = useNav();
  return (
    <Screen>
      <ChlopaNieMa title="Takiego chłopa nie ma.">
        <Pressable onPress={() => nav.push(paths.people())} accessibilityRole="link">
          <Text size={16}>
            Nie mamy tej osoby w{" "}
            <Text size={16} tone="accent" weight="semibold">
              indeksie ludzi
            </Text>
            .
          </Text>
        </Pressable>
      </ChlopaNieMa>
    </Screen>
  );
}

export default function PersonScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const record = usePerson(slug ?? "");
  const nav = useNav();
  const colors = useColors();
  const sections = useMemo(() => (record ? groupByYear(record.appearances) : []), [record]);

  if (record === undefined) {
    return (
      <>
        <Stack.Screen options={{ title: "" }} />
        <Loading />
      </>
    );
  }
  if (record === null) {
    return (
      <>
        <Stack.Screen options={{ title: "Ludzie" }} />
        <NotFound />
      </>
    );
  }

  const { person, appearances } = record;
  return (
    <>
      <Stack.Screen options={{ title: person.name, headerLargeTitle: true }} />
      <SectionList
        sections={sections}
        keyExtractor={(appearance) => appearance.episode.videoId}
        renderItem={({ item }) => (
          <EpisodeRow
            videoId={item.episode.videoId}
            title={item.episode.title}
            date={item.episode.date}
            badge={item.startSeconds === null ? undefined : formatTimestamp(item.startSeconds)}
            onPress={() => nav.episode(item.episode.videoId, item.startSeconds)}
          />
        )}
        renderSectionHeader={({ section }) => (
          <View style={[styles.year, { backgroundColor: colors.bg }]}>
            <Text mono size={15} tone="dim" accessibilityRole="header">
              {section.title}
            </Text>
          </View>
        )}
        ListHeaderComponent={<PersonHeader person={person} shownCount={appearances.length} />}
        stickySectionHeadersEnabled
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.content}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 48 },
  year: { paddingTop: 16, paddingBottom: 4 },
});
