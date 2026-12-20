import { Stack } from "expo-router";
import { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { RankedRow } from "@/components/RankedRow";
import { Loading } from "@/components/Screen";
import { ListStart, RowSeparator } from "@/components/Section";
import SegmentedControl from "@/components/SegmentedControl";
import { Text } from "@/components/Text";
import { useLoreList, useLoreTrending } from "@/data/lore";
import { episodesLabel } from "@/lib/format";
import type { LoreEntry } from "@/data/types";
import { useNav } from "@/lib/nav";
import { gutter, useColors } from "@/theme";

type Board = { segment: string; title: string; note?: string; entries: LoreEntry[] | undefined; countOf: (entry: LoreEntry) => number };

function episodeCountOf(entry: LoreEntry) {
  return entry.episodeCount;
}

function recentCountOf(entry: LoreEntry) {
  return entry.recentCount ?? 0;
}

function useBoards(): Board[] {
  const trending = useLoreTrending(15);
  const jokes = useLoreList("joke");
  const topics = useLoreList("topic");
  return [
    { segment: "Na czasie", title: "Na czasie", note: "Odcinki z ostatnich 12 miesięcy", entries: trending, countOf: recentCountOf },
    { segment: "Wszech czasów", title: "Wszech czasów", note: "Wszystkie odcinki od 2011 roku", entries: jokes, countOf: episodeCountOf },
    { segment: "Tematy", title: "Tematy powtarzane w wielu odcinkach", entries: topics, countOf: episodeCountOf },
  ];
}

function BoardIntro({ boards, selected, onSelect }: { boards: Board[]; selected: number; onSelect: (index: number) => void }) {
  const board = boards[selected];
  return (
    <View style={styles.intro}>
      <Text>
        Policzone po liczbie odcinków, w których coś padło. Na czasie liczy tylko ostatnie 12 miesięcy.
      </Text>
      <SegmentedControl
        values={boards.map((option) => option.segment)}
        selectedIndex={selected}
        onChange={(event) => onSelect(event.nativeEvent.selectedSegmentIndex)}
        accessibilityLabel="Ranking"
      />
      <View style={styles.head}>
        <Text variant="h2" accessibilityRole="header">
          {board.title}
        </Text>
        {board.note && (
          <Text variant="meta" tone="ink2">
            {board.note}
          </Text>
        )}
      </View>
      <ListStart />
    </View>
  );
}

export default function Ranking() {
  const colors = useColors();
  const nav = useNav();
  const boards = useBoards();
  const [selected, setSelected] = useState(0);
  const { entries, countOf } = boards[selected];
  const max = Math.max(1, ...(entries ?? []).map(countOf));

  return (
    <>
      <Stack.Screen options={{ title: "Ranking", headerLargeTitle: true }} />
      <FlatList
        testID="ranking-screen"
        style={{ backgroundColor: colors.page }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        data={entries ?? []}
        keyExtractor={(entry) => entry.slug}
        ListHeaderComponent={<BoardIntro boards={boards} selected={selected} onSelect={setSelected} />}
        ListEmptyComponent={entries ? undefined : <Loading />}
        ItemSeparatorComponent={RowSeparator}
        renderItem={({ item, index }) => (
          <RankedRow
            place={index + 1}
            title={item.name}
            count={countOf(item)}
            countLabel={episodesLabel(countOf(item))}
            share={countOf(item) / max}
            onPress={() => nav.loreEntry(item.slug)}
          />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingBottom: 64 },
  intro: { gap: 16, paddingTop: 8 },
  head: { gap: 4, paddingTop: 16 },
});
