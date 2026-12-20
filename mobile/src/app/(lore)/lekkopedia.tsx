import { Stack } from "expo-router";
import { useState } from "react";
import { SectionList, StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { HeaderButton } from "@/components/HeaderButton";
import { LoreRow } from "@/components/lore/LoreRow";
import { ShowMore } from "@/components/lore/ShowMore";
import { TierHeader } from "@/components/lore/TierHeader";
import { byLastSeen, KIND_LABELS, KINDS, matchesQuery, type LoreKind } from "@/components/lore/filter";
import { Loading } from "@/components/Screen";
import SegmentedControl from "@/components/SegmentedControl";
import { RowSeparator } from "@/components/Section";
import { Text } from "@/components/Text";
import { useLoreList } from "@/data/lore";
import type { LoreEntry } from "@/data/types";
import { TIERS_DESCENDING } from "@/lib/lore";
import { paths, useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

const TIER_PREVIEW = 12;

type TierSection = { tier: number; total: number; data: LoreEntry[] };

function tierSections(entries: LoreEntry[], expanded: Set<number>, expandAll: boolean): TierSection[] {
  return TIERS_DESCENDING.flatMap((tier) => {
    const inTier = entries.filter((entry) => entry.tier === tier);
    if (inTier.length === 0) {
      return [];
    }
    const showAll = expandAll || expanded.has(tier);
    return [{ tier, total: inTier.length, data: showAll ? inTier : inTier.slice(0, TIER_PREVIEW) }];
  });
}

function Intro({ kind, onKindChange }: { kind: LoreKind; onKindChange: (kind: LoreKind) => void }) {
  const nav = useNav();
  return (
    <View style={styles.intro}>
      <Text>
        Hasła, bez których żaden widz nie zrozumie komentarzy. Każde z pierwszym wystąpieniem i listą wszystkich momentów. Najczęstsze są w{" "}
        <Text underline onPress={() => nav.push(paths.ranking())} accessibilityRole="link">
          rankingu
        </Text>
        .
      </Text>
      <SegmentedControl
        values={KINDS.map((option) => KIND_LABELS[option])}
        selectedIndex={KINDS.indexOf(kind)}
        onChange={(event) => onKindChange(KINDS[event.nativeEvent.selectedSegmentIndex])}
        accessibilityLabel="Rodzaj haseł"
      />
    </View>
  );
}

export default function LoreIndex() {
  const colors = useColors();
  const nav = useNav();
  const [kind, setKind] = useState<LoreKind>("joke");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const entries = useLoreList(kind);
  const matching = (entries ?? []).filter((entry) => matchesQuery(entry, query)).sort(byLastSeen);
  const sections = tierSections(matching, expanded, query.trim().length > 0);

  const changeKind = (next: LoreKind) => {
    setKind(next);
    setExpanded(new Set());
  };
  const expandTier = (tier: number) => setExpanded((current) => new Set(current).add(tier));

  return (
    <>
      <Stack.SearchBar
        placeholder="Szukaj hasła"
        placement="stacked"
        hideWhenScrolling={false}
        onChangeText={(event) => setQuery(event.nativeEvent.text)}
        onCancelButtonPress={() => setQuery("")}
        tintColor={colors.ink}
      />
      <HeaderButton sf="chart.bar" md="leaderboard" label="Ranking" onPress={() => nav.push(paths.ranking())} />
      <SectionList
        testID="lore-screen"
        style={{ backgroundColor: colors.page }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        keyboardDismissMode="on-drag"
        sections={sections}
        keyExtractor={(entry) => entry.slug}
        ListHeaderComponent={<Intro kind={kind} onKindChange={changeKind} />}
        ListEmptyComponent={entries ? <ChlopaNieMa title="Takiego hasła nie ma." /> : <Loading />}
        renderSectionHeader={({ section }) => <TierHeader tier={section.tier} count={section.total} />}
        renderSectionFooter={({ section }) =>
          section.data.length < section.total ? <ShowMore total={section.total} onPress={() => expandTier(section.tier)} /> : null
        }
        renderItem={({ item }) => <LoreRow entry={item} onPress={() => nav.loreEntry(item.slug)} />}
        ItemSeparatorComponent={RowSeparator}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 48 },
  intro: { gap: 16, paddingTop: 8 },
});
