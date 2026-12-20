import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SectionList, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { countByYear, YearChart } from "@/components/charts/YearChart";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { EpisodeRow } from "@/components/EpisodeRow";
import { OccurrenceRow } from "@/components/lore/OccurrenceRow";
import { YearHeader } from "@/components/lore/YearHeader";
import { Loading, Screen } from "@/components/Screen";
import { Rows, RowSeparator, SectionHead } from "@/components/Section";
import { Text } from "@/components/Text";
import { Tier } from "@/components/Tier";
import { useLoreEntry } from "@/data/lore";
import type { LoreEntry, LoreOccurrence } from "@/data/types";
import { episodesLabel, formatDate, formatTimestamp, yearOf } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

type YearSection = { year: string; data: LoreOccurrence[] };
type Appearance = LoreEntry["first"];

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

function AppearanceRow({ label, appearance }: { label: string; appearance: Appearance }) {
  const nav = useNav();
  const { episode, startSeconds } = appearance;
  return (
    <EpisodeRow
      videoId={episode.videoId}
      title={episode.title}
      badge={startSeconds === null ? undefined : formatTimestamp(startSeconds)}
      meta={`${label}: ${formatDate(episode.date)}`}
      onPress={() => nav.episode(episode.videoId, startSeconds)}
    />
  );
}

function Occurrences({ entry, occurrences }: { entry: LoreEntry; occurrences: LoreOccurrence[] }) {
  const firstYear = yearOf(entry.first.episode.date) ?? 2011;
  const spansYears = firstYear < new Date().getFullYear();
  return (
    <View style={styles.occurrences}>
      <SectionHead title="Wszystkie wystąpienia" count={occurrences.length} />
      {spansYears && (
        <YearChart counts={countByYear(occurrences.map((occurrence) => occurrence.episode.date))} from={firstYear} label="Wystąpienia w kolejnych latach" />
      )}
    </View>
  );
}

function EntryHeader({ entry, occurrences }: { entry: LoreEntry; occurrences: LoreOccurrence[] }) {
  const { first, lastSeen } = entry;
  return (
    <View style={styles.header}>
      <Text variant="h1" accessibilityRole="header">
        {entry.name}
      </Text>
      {entry.aliases.length > 0 && (
        <Text variant="meta" tone="ink2">
          Też: {entry.aliases.join(", ")}
        </Text>
      )}
      <View style={styles.meta}>
        <Tier tier={entry.tier} />
        <Text variant="meta" tone="ink2">
          {episodesLabel(entry.episodeCount)}, miejsce {entry.rank} w rankingu
        </Text>
        {entry.recentCount !== undefined && (
          <Text variant="meta" tone="ink2">
            {recentLine(entry.recentCount)}
          </Text>
        )}
      </View>
      <Text>{entry.description}</Text>
      {entry.origin !== "nie wiadomo" && <Text>{entry.origin}</Text>}
      <Rows style={styles.appearances}>
        <AppearanceRow label="Pierwsze wystąpienie" appearance={first} />
        {lastSeen.episode.videoId !== first.episode.videoId && <AppearanceRow label="Ostatnio" appearance={lastSeen} />}
      </Rows>
      <Occurrences entry={entry} occurrences={occurrences} />
    </View>
  );
}

function NotFound() {
  const nav = useNav();
  return (
    <Screen>
      <ChlopaNieMa title="Takiego hasła nie ma.">
        <Text>
          Może jeszcze nie trafiło do{" "}
          <Text underline onPress={() => nav.tab("(lore)")} accessibilityRole="link">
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
  const phrases = [entry.name, ...entry.aliases];
  return (
    <>
      <Stack.Screen options={{ title: scrolled ? entry.name : "" }} />
      <SectionList
        testID="lore-entry-screen"
        style={{ backgroundColor: colors.page }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        sections={groupOccurrencesByYear(occurrences)}
        keyExtractor={(occurrence, index) => `${occurrence.episode.videoId}-${occurrence.startSeconds}-${index}`}
        ListHeaderComponent={<EntryHeader entry={entry} occurrences={occurrences} />}
        renderSectionHeader={({ section }) => <YearHeader year={section.year} count={section.data.length} />}
        ItemSeparatorComponent={RowSeparator}
        renderItem={({ item }) => (
          <OccurrenceRow occurrence={item} phrases={phrases} onPress={() => nav.episode(item.episode.videoId, item.startSeconds)} />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 64 },
  header: { gap: 12, paddingTop: 8 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 4 },
  appearances: { marginTop: 20 },
  occurrences: { marginTop: 36, gap: 8 },
});
