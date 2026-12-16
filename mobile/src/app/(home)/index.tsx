import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Chip, Chips } from "@/components/Chip";
import { EpisodeRow } from "@/components/EpisodeRow";
import { GameTeasers, useTeaserSeed } from "@/components/GameTeasers";
import { Screen } from "@/components/Screen";
import { Section } from "@/components/Section";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { Ticker } from "@/components/Ticker";
import { Tier } from "@/components/Tier";
import { useLatestEpisodes } from "@/data/archive";
import { useNextEpisodeEstimate } from "@/data/content";
import { useLoreFeatured } from "@/data/lore";
import { useSearchChips } from "@/data/searchChips";
import type { NextEpisodeEstimate } from "@/data/types";
import { formatAgo, formatDate, formatTimestamp, splitDuration } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { useColors } from "@/theme";

const SHORT_WEEKDAYS = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];
const DAY_MS = 86_400_000;
const LATE_WINDOW_MS = 6 * 3_600_000;

function useNow(intervalMs: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function scheduleLabel(estimate: NextEpisodeEstimate) {
  const days = [...estimate.weekdays].sort((a, b) => a - b);
  const isWorkweek = days.join(",") === "1,2,3,4,5";
  const daysLabel = isWorkweek ? "pn–pt" : days.map((day) => SHORT_WEEKDAYS[day]).join(", ");
  return `Zwykle ${daysLabel}, ${estimate.typicalTime}.`;
}

function nextSlot(estimate: NextEpisodeEstimate, now: number) {
  if (estimate.nextAt === null || now <= estimate.nextAt + LATE_WINDOW_MS) {
    return estimate.nextAt;
  }
  let slot = estimate.nextAt;
  while (slot <= now || !estimate.weekdays.includes(new Date(slot).getDay())) {
    slot += DAY_MS;
  }
  return slot;
}

function isOverdue(estimate: NextEpisodeEstimate, now: number) {
  const slot = nextSlot(estimate, now);
  return slot !== null && slot <= now && estimate.latest.publishedAt < slot;
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.unit, { backgroundColor: colors.panel }]}>
      <Text mono weight="bold" size={36} style={styles.unitValue}>
        {String(value).padStart(2, "0")}
      </Text>
      <Text size={12} tone="dim">
        {label}
      </Text>
    </View>
  );
}

function Countdown({ target, now }: { target: number; now: number }) {
  const { days, hours, minutes, seconds } = splitDuration(target - now);
  return (
    <View style={styles.countdown} accessibilityRole="timer" accessibilityLabel="Czas do następnego odcinka">
      {days > 0 && <CountdownUnit value={days} label="dni" />}
      <CountdownUnit value={hours} label="godz" />
      <CountdownUnit value={minutes} label="min" />
      <CountdownUnit value={seconds} label="sek" />
    </View>
  );
}

function NextEpisode({ estimate, now }: { estimate: NextEpisodeEstimate; now: number }) {
  if (isOverdue(estimate, now)) {
    return (
      <View style={styles.next}>
        <Text weight="semibold" size={18} tone="soft">
          Kacper jeszcze nie kliknął.
        </Text>
        <Text size={14} tone="dim">
          Miało być o {estimate.typicalTime}. Palec już nad przyciskiem, chyba.
        </Text>
      </View>
    );
  }
  const slot = nextSlot(estimate, now);
  return (
    <View style={styles.next}>
      <Text weight="semibold" size={18} tone="soft">
        Kolejny odcinek za
        <Text weight="bold" size={18} tone="accent">
          *
        </Text>
      </Text>
      {slot !== null && <Countdown target={slot} now={now} />}
      <Text size={14} tone="dim">
        <Text size={14} tone="accent" weight="bold">
          *
        </Text>
        jak Kacper kliknie „Opublikuj”. {scheduleLabel(estimate)}
      </Text>
    </View>
  );
}

function Hero() {
  const estimate = useNextEpisodeEstimate();
  const now = useNow(1000);
  const nav = useNav();
  if (!estimate) {
    return <View style={styles.heroPlaceholder} />;
  }
  const { latest } = estimate;
  return (
    <View style={styles.hero}>
      <NextEpisode estimate={estimate} now={now} />
      <Pressable style={styles.latest} onPress={() => nav.episode(latest.videoId)} accessibilityRole="link">
        <Thumb videoId={latest.videoId} title={latest.title} width={132} />
        <View style={styles.latestText}>
          <Text size={13} tone="dim">
            Ostatni odcinek {formatAgo(now - latest.publishedAt)}
          </Text>
          <Text weight="semibold" size={15} numberOfLines={3}>
            {latest.title}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

function SearchEntry({ chips }: { chips: string[] }) {
  const colors = useColors();
  const nav = useNav();
  return (
    <View style={styles.searchEntry}>
      <Text weight="bold" size={28} style={styles.searchTitle} accessibilityRole="header">
        Co pamiętasz z odcinka?
      </Text>
      <Pressable
        onPress={() => nav.search("")}
        style={[styles.prompt, { backgroundColor: colors.panel, borderColor: colors.line }]}
        accessibilityRole="search"
        accessibilityLabel="Szukaj w odcinkach"
      >
        <Text mono size={20} tone="accent">
          /
        </Text>
        <Text size={17} tone="dim">
          słowo, które padło, osoba, temat
        </Text>
      </Pressable>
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
  const colors = useColors();
  if (!lore) {
    return null;
  }
  return (
    <Section title="Lekkopedia" action="wszystkie hasła" onAction={() => nav.tab("(lore)")}>
      <View style={[styles.rule, { borderTopColor: colors.line }]}>
        {lore.map((entry) => (
          <Pressable
            key={entry.slug}
            onPress={() => nav.loreEntry(entry.slug)}
            style={({ pressed }) => [styles.loreRow, { borderBottomColor: colors.line, opacity: pressed ? 0.6 : 1 }]}
          >
            <Text weight="semibold">{entry.name}</Text>
            <Tier tier={entry.tier} />
            <Text size={14} tone="dim">
              {entry.episodeCount} odc. · ostatnio {formatDate(entry.lastSeen.episode.date)}
            </Text>
          </Pressable>
        ))}
      </View>
    </Section>
  );
}

function LatestEpisodes() {
  const episodes = useLatestEpisodes(6);
  const nav = useNav();
  return (
    <Section title="Najnowsze odcinki">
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
    </Section>
  );
}

export default function Home() {
  const { chips, redraw } = useSearchChips();
  const { seed, reseed } = useTeaserSeed();
  const refresh = () => {
    redraw();
    reseed();
  };
  return (
    <Screen onRefresh={refresh}>
      <Ticker />
      <Hero />
      <SearchEntry chips={chips} />
      <Section title="Zagraj">
        <GameTeasers seed={seed} />
      </Section>
      <LoreTeaser />
      <LatestEpisodes />
    </Screen>
  );
}


const styles = StyleSheet.create({
  hero: { gap: 16, paddingTop: 16 },
  heroPlaceholder: { height: 220 },
  next: { gap: 8 },
  countdown: { flexDirection: "row", gap: 6 },
  unit: { alignItems: "center", borderRadius: 12, borderCurve: "continuous", paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6 },
  unitValue: { lineHeight: 40, fontVariant: ["tabular-nums"], minWidth: 46, textAlign: "center" },
  latest: { flexDirection: "row", gap: 12, alignItems: "center" },
  latestText: { flex: 1, gap: 2 },
  searchEntry: { paddingTop: 28, gap: 12 },
  searchTitle: { letterSpacing: -0.6, lineHeight: 34 },
  prompt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  loreRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    columnGap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
