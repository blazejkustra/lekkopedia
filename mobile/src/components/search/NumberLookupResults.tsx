import { View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { EpisodeRow } from "@/components/EpisodeRow";
import { Rows, SectionHead } from "@/components/Section";
import { Text } from "@/components/Text";
import type { NumberLookup } from "@/data/episodeNumbers";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";

function MissingNumber({ lookup }: { lookup: NumberLookup }) {
  if (lookup.number > lookup.highestKnown) {
    return (
      <ChlopaNieMa title={`Odcinka #${lookup.number} jeszcze nie ma.`}>
        <Text>Ostatni odcinek z numerem w tytule to #{lookup.highestKnown}.</Text>
      </ChlopaNieMa>
    );
  }
  return (
    <ChlopaNieMa title={`Odcinka #${lookup.number} nie znaleźliśmy po numerze.`}>
      <Text>Od 2023 roku tytuły zwykle nie mają numerów, więc część odcinków da się znaleźć tylko po temacie.</Text>
    </ChlopaNieMa>
  );
}

function NumberMatches({ lookup }: { lookup: NumberLookup }) {
  const nav = useNav();
  return (
    <View style={{ marginTop: 32 }}>
      <SectionHead title={`Odcinek #${lookup.number}`} count={lookup.matches.length} />
      <Rows>
        {lookup.matches.map((episode) => (
          <EpisodeRow key={episode.videoId} videoId={episode.videoId} title={episode.title} meta={formatDate(episode.date)} onPress={() => nav.episode(episode.videoId)} />
        ))}
      </Rows>
    </View>
  );
}

export function NumberLookupResults({ lookup }: { lookup: NumberLookup }) {
  return lookup.matches.length > 0 ? <NumberMatches lookup={lookup} /> : <MissingNumber lookup={lookup} />;
}
