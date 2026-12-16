import { Pressable, StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Label } from "@/components/Section";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import type { NumberLookup } from "@/data/episodeNumbers";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { useColors } from "@/theme";

function MissingNumber({ lookup }: { lookup: NumberLookup }) {
  if (lookup.number > lookup.highestKnown) {
    return (
      <ChlopaNieMa title={`Odcinka #${lookup.number} jeszcze nie ma.`}>
        <Text tone="soft">Ostatni odcinek z numerem w tytule to #{lookup.highestKnown}.</Text>
      </ChlopaNieMa>
    );
  }
  return (
    <ChlopaNieMa title={`Odcinka #${lookup.number} nie znaleźliśmy po numerze.`}>
      <Text tone="soft">Od 2023 roku tytuły zwykle nie mają numerów, więc część odcinków da się znaleźć tylko po temacie.</Text>
    </ChlopaNieMa>
  );
}

function NumberMatches({ lookup }: { lookup: NumberLookup }) {
  const colors = useColors();
  const nav = useNav();
  return (
    <View>
      <Label count={lookup.matches.length}>{`Odcinek #${lookup.number}`}</Label>
      <View style={[styles.rows, { borderTopColor: colors.line }]}>
        {lookup.matches.map((episode) => (
          <Pressable
            key={episode.videoId}
            onPress={() => nav.episode(episode.videoId)}
            style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
            accessibilityRole="link"
          >
            <Thumb videoId={episode.videoId} title={episode.title} width={132} />
            <View style={styles.body}>
              <Text weight="semibold" size={15} numberOfLines={3}>
                {episode.title}
              </Text>
              <Text size={13} tone="dim">
                {formatDate(episode.date)}
              </Text>
              <Text size={14} weight="semibold" tone="accent" style={styles.open}>
                Otwórz odcinek
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function NumberLookupResults({ lookup }: { lookup: NumberLookup }) {
  return lookup.matches.length > 0 ? <NumberMatches lookup={lookup} /> : <MissingNumber lookup={lookup} />;
}

const styles = StyleSheet.create({
  rows: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: "flex-start" },
  body: { flex: 1, gap: 2 },
  open: { marginTop: 4 },
});
