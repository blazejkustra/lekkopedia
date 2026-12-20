import { Stack, useLocalSearchParams, useNavigation, type NativeStackNavigationProp } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, SectionList, StyleSheet, View } from "react-native";
import type { SearchBarCommands } from "react-native-screens";
import { ListStart, RowSeparator, SectionHead } from "@/components/Section";
import { Text } from "@/components/Text";
import { HitGroup } from "@/components/search/HitGroup";
import { NumberLookupResults } from "@/components/search/NumberLookupResults";
import { NoTextResults, Searching, TryChips } from "@/components/search/SearchStates";
import { buildSections, isSearchable, type HitSection } from "@/components/search/sections";
import { useDebounced, useSearch } from "@/data/archive";
import { lookupEpisodeNumber, type NumberLookup } from "@/data/episodeNumbers";
import { useSearchChips } from "@/data/searchChips";
import { paths, useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

const DEBOUNCE_MS = 250;

function useSearchTerm() {
  const navigation = useNavigation<NativeStackNavigationProp<{ szukaj: { q?: string } }>>();
  const { q = "" } = useLocalSearchParams<{ q?: string }>();
  const barRef = useRef<SearchBarCommands>(null);
  const syncedQuery = useRef<string | null>(null);
  const [term, setTerm] = useState(q);
  const debounced = useDebounced(term, DEBOUNCE_MS);

  const fill = (text: string) => {
    setTerm(text);
    barRef.current?.setText(text);
  };

  useEffect(() => {
    if (q !== syncedQuery.current) {
      syncedQuery.current = q;
      fill(q);
    }
  }, [q]);

  useEffect(() => {
    const trimmed = debounced.trim();
    if (trimmed !== syncedQuery.current) {
      syncedQuery.current = trimmed;
      navigation.setParams({ q: trimmed });
    }
  }, [debounced, navigation]);

  return { term, setTerm, fill, debounced, barRef };
}

function ResultsHead({ lookup, term, showCounter }: { lookup: NumberLookup | null; term: string; showCounter: boolean }) {
  const nav = useNav();
  return (
    <View>
      {lookup && <NumberLookupResults lookup={lookup} />}
      {showCounter && (
        <Pressable onPress={() => nav.push(paths.counter(term))} style={styles.counter} accessibilityRole="link">
          <Text variant="meta" underline>
            ile razy padło
          </Text>
        </Pressable>
      )}
    </View>
  );
}

type EmptyStateProps = { term: string; lookup: NumberLookup | null; loading: boolean; chips: string[]; onPick: (chip: string) => void };

function EmptyState({ term, lookup, loading, chips, onPick }: EmptyStateProps) {
  if (!isSearchable(term)) {
    return <TryChips chips={chips} onPick={onPick} />;
  }
  if (loading) {
    return <Searching />;
  }
  return lookup ? null : <NoTextResults term={term} />;
}

export default function Search() {
  const colors = useColors();
  const nav = useNav();
  const { chips } = useSearchChips();
  const { term, setTerm, fill, debounced, barRef } = useSearchTerm();
  const lookup = lookupEpisodeNumber(debounced);
  const result = useSearch(debounced);
  const searchingText = debounced.trim().length >= 2;
  const sections: HitSection[] = result && searchingText ? buildSections(result, debounced) : [];

  const openSingleMatch = () => {
    const typed = lookupEpisodeNumber(term);
    if (typed && typed.matches.length === 1) {
      nav.episode(typed.matches[0].videoId);
    }
  };

  return (
    <>
      <Stack.SearchBar
        ref={barRef}
        placement="automatic"
        placeholder="słowo, które padło, osoba, temat"
        autoCapitalize="none"
        hideWhenScrolling={false}
        tintColor={colors.ink}
        textColor={colors.ink}
        onChangeText={(event) => setTerm(event.nativeEvent.text)}
        onCancelButtonPress={() => setTerm("")}
        onSearchButtonPress={openSingleMatch}
      />
      <SectionList
        testID="search-screen"
        sections={sections}
        keyExtractor={(group) => group.episode.videoId}
        renderItem={({ item }) => <HitGroup group={item} term={debounced} />}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <SectionHead title={section.label} count={section.count} />
            <ListStart />
          </View>
        )}
        ItemSeparatorComponent={RowSeparator}
        ListHeaderComponent={<ResultsHead lookup={lookup} term={debounced.trim()} showCounter={sections.length > 0} />}
        ListEmptyComponent={
          <EmptyState term={debounced} lookup={lookup} loading={searchingText && result === undefined} chips={chips} onPick={fill} />
        }
        stickySectionHeadersEnabled={false}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.page }}
        contentContainerStyle={styles.content}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 48 },
  counter: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", marginTop: 4 },
  sectionHead: { marginTop: 32 },
});
