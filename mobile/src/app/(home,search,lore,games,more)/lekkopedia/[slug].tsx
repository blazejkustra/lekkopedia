import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SectionList, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { AppearanceCard } from "@/components/lore/AppearanceCard";
import { OccurrenceRow } from "@/components/lore/OccurrenceRow";
import { YearBars } from "@/components/lore/YearBars";
import { YearHeader } from "@/components/lore/YearHeader";
import { Loading, Screen } from "@/components/Screen";
import { Label } from "@/components/Section";
import { Text } from "@/components/Text";
import { Tier } from "@/components/Tier";
import { useLoreEntry } from "@/data/lore";
import type { LoreEntry, LoreOccurrence } from "@/data/types";
import { episodesLabel } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

type YearSection = { year: string; data: LoreOccurrence[] };

const TITLE_SCROLL_OFFSET = 40;

function useTitleAfterScroll() {
  const [scrolled, setScrolled] = useState(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentInset } = event.nativeEvent;
    setScrolled(contentOffset.y + contentInset.top > TITLE_SCROLL_OFFSET);
  };
  return { scrolled, onScroll };
}

function groupOccurrencesByYear(occurrences: LoreOccurrence[]): YearSection[] {
  const years = new Map<string, LoreOccurrence[]>();
  for (const occurrence of occurrences) {
    const year = occurrence.episode.date?.slice(0, 4) ?? "?";
    years.set(year, [...(years.get(year) ?? []), occurrence]);
  }
  return [...years.entries()].map(([year, data]) => ({ year, data }));
}

function recentLine(recentCount: number) {
  return recentCount > 0 ? `W ostatnich 12 miesiącach: ${episodesLabel(recentCount)}.` : "W ostatnich 12 miesiącach nie padło.";
}

function EntryHeader({ entry, occurrences }: { entry: LoreEntry; occurrences: LoreOccurrence[] }) {
  const nav = useNav();
  const { first, lastSeen } = entry;
  return (
    <View style={styles.header}>
      <Text weight="bold" size={30} style={styles.title} accessibilityRole="header">
        {entry.name}
      </Text>
      {entry.aliases.length > 0 && (
        <Text size={14} tone="dim">
          Też: {entry.aliases.join(", ")}
        </Text>
      )}
      <View style={styles.meta}>
        <Tier tier={entry.tier} />
        <Text size={14} tone="dim">
          {episodesLabel(entry.episodeCount)}, miejsce {entry.rank} w rankingu
        </Text>
      </View>
      <Text size={18} tone="soft">
        {entry.description}
      </Text>
      {entry.origin !== "nie wiadomo" && <Text>{entry.origin}</Text>}
      <View style={styles.appearances}>
        <AppearanceCard label="Pierwsze wystąpienie" appearance={first} onPress={() => nav.episode(first.episode.videoId, first.startSeconds)} />
        {lastSeen.episode.videoId !== first.episode.videoId && (
          <AppearanceCard label="Ostatnio" appearance={lastSeen} onPress={() => nav.episode(lastSeen.episode.videoId, lastSeen.startSeconds)} />
        )}
      </View>
      <Text size={14} tone="dim">
        {recentLine(entry.recentCount)}
      </Text>
      <YearBars occurrences={occurrences} />
      <Label count={occurrences.length}>Wszystkie wystąpienia</Label>
    </View>
  );
}

function NotFound() {
  const nav = useNav();
  return (
    <Screen>
      <ChlopaNieMa title="Takiego hasła nie ma.">
        <Text tone="soft">
          Może jeszcze nie trafiło do{" "}
          <Text tone="accent" weight="semibold" onPress={() => nav.tab("(lore)")} accessibilityRole="link">
            Lekkopedii
          </Text>
          .
        </Text>
      </ChlopaNieMa>
    </Screen>
  );
}

export default function LoreEntryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const record = useLoreEntry(slug);
  const nav = useNav();
  const colors = useColors();
  const { scrolled, onScroll } = useTitleAfterScroll();

  if (record === undefined) {
    return (
      <Screen>
        <Stack.Screen options={{ title: "" }} />
        <Loading />
      </Screen>
    );
  }
  if (record === null) {
    return (
      <>
        <Stack.Screen options={{ title: "Lekkopedia" }} />
        <NotFound />
      </>
    );
  }

  const { entry, occurrences } = record;
  return (
    <>
      <Stack.Screen options={{ title: scrolled ? entry.name : "" }} />
      <SectionList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        sections={groupOccurrencesByYear(occurrences)}
        keyExtractor={(occurrence, index) => `${occurrence.episode.videoId}-${occurrence.startSeconds}-${index}`}
        ListHeaderComponent={<EntryHeader entry={entry} occurrences={occurrences} />}
        renderSectionHeader={({ section }) => <YearHeader year={section.year} />}
        renderItem={({ item }) => <OccurrenceRow occurrence={item} onPress={() => nav.episode(item.episode.videoId, item.startSeconds)} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 48 },
  header: { gap: 10, paddingTop: 8 },
  title: { letterSpacing: -0.6, lineHeight: 36 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  appearances: { gap: 10, marginTop: 6 },
});
