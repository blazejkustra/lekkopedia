import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CaptionFieldLink } from "@/components/CaptionField";
import { Chip, Chips } from "@/components/Chip";
import { EpisodeRow } from "@/components/EpisodeRow";
import { GameTeasers } from "@/components/GameTeasers";
import { HomeFrame } from "@/components/home/HomeFrame";
import { Schedule } from "@/components/home/Schedule";
import { Screen } from "@/components/Screen";
import { Rows, Section } from "@/components/Section";
import { Text } from "@/components/Text";
import { Tier } from "@/components/Tier";
import { useLatestEpisodes } from "@/data/archive";
import { useLoreFeatured } from "@/data/lore";
import { useSearchChips } from "@/data/searchChips";
import { episodesLabel, formatDate, formatTimestamp } from "@/lib/format";
import { useNav } from "@/lib/nav";

function HomeSearch({ chips }: { chips: string[] }) {
  const nav = useNav();
  return (
    <View style={styles.search}>
      <Text variant="display" accessibilityRole="header">
        Co pamiętasz z odcinka?
      </Text>
      <CaptionFieldLink placeholder="słowo, które padło, osoba, temat" label="Szukaj w odcinkach" submitLabel="Szukaj" onPress={() => nav.search("")} />
      <Chips>
        {chips.map((chip) => (
          <Chip key={chip} label={chip} onPress={() => nav.search(chip)} />
        ))}
      </Chips>
    </View>
  );
}

function LoreTeaser() {
  const lore = useLoreFeatured(6);
  const nav = useNav();
  if (!lore) {
    return null;
  }
  return (
    <Section title="Lekkopedia" action="wszystkie hasła" onAction={() => nav.tab("(lore)")}>
      <Rows>
        {lore.map((entry) => (
          <Pressable
            key={entry.slug}
            onPress={() => nav.loreEntry(entry.slug)}
            accessibilityRole="link"
            style={({ pressed }) => [styles.loreRow, pressed && styles.pressed]}
          >
            <View style={styles.loreName}>
              <Text variant="h3" underline>
                {entry.name}
              </Text>
              <Tier tier={entry.tier} />
            </View>
            <Text variant="meta" tone="ink2">
              {episodesLabel(entry.episodeCount)}, ostatnio {formatDate(entry.lastSeen.episode.date)}
            </Text>
          </Pressable>
        ))}
      </Rows>
    </Section>
  );
}

function LatestEpisodes() {
  const episodes = useLatestEpisodes(6);
  const nav = useNav();
  return (
    <Section title="Najnowsze odcinki">
      <Rows>
        {(episodes ?? []).map((episode) => (
          <EpisodeRow
            key={episode._id}
            videoId={episode.videoId}
            title={episode.title}
            date={episode.date}
            summary={episode.summary}
            badge={formatTimestamp(episode.durationSeconds)}
            onPress={() => nav.episode(episode.videoId)}
          />
        ))}
      </Rows>
    </Section>
  );
}

export default function Home() {
  const { chips, redraw } = useSearchChips();
  const [frameSeed, setFrameSeed] = useState(Math.random);
  const refresh = () => {
    redraw();
    setFrameSeed(Math.random());
  };
  return (
    <Screen onRefresh={refresh} testID="home-screen">
      <HomeFrame seed={frameSeed} />
      <Schedule />
      <HomeSearch chips={chips} />
      <Section title="Zagraj">
        <GameTeasers />
      </Section>
      <LoreTeaser />
      <LatestEpisodes />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { marginTop: 32, gap: 16 },
  loreRow: { paddingVertical: 12, gap: 4 },
  loreName: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4 },
  pressed: { opacity: 0.6 },
});
