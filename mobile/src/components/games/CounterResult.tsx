import { StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Loading } from "@/components/Screen";
import { Text } from "@/components/Text";
import { usePhraseCount } from "@/data/content";
import type { PhraseStat } from "@/data/types";
import { countLabel, inEpisodesLabel } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { CounterYearChart } from "./CounterYearChart";

type PhraseCount = NonNullable<ReturnType<typeof usePhraseCount>>;

function timesLabel(count: number) {
  return countLabel(count, "raz", "razy", "razy");
}

function foldPhrase(value: string) {
  return value.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function yearsFor(phrase: string, result: PhraseCount, top: PhraseStat[] | undefined) {
  const known = top?.find((item) => foldPhrase(item.phrase) === foldPhrase(phrase));
  if (known) {
    return known.byYear;
  }
  return !result.capped && result.byYear.length > 0 ? result.byYear : undefined;
}

export function CounterResult({ phrase, top }: { phrase: string; top: PhraseStat[] | undefined }) {
  const result = usePhraseCount(phrase);
  const nav = useNav();
  if (!result) {
    return <Loading label="liczę…" />;
  }
  if (result.segmentCount === 0) {
    return (
      <ChlopaNieMa title="Nie padło. Chłopa nie ma.">
        <Text tone="soft">W transkrypcjach nie ma „{phrase}”. Napisy są automatyczne, więc spróbuj krótszej wersji.</Text>
      </ChlopaNieMa>
    );
  }
  const byYear = yearsFor(phrase, result, top);
  return (
    <View style={styles.result}>
      <View style={styles.headline} accessibilityRole="header">
        {result.capped && (
          <Text weight="medium" size={20} tone="dim">
            co najmniej
          </Text>
        )}
        <Text weight="bold" size={44} style={styles.big}>
          {timesLabel(result.segmentCount)}
        </Text>
      </View>
      <Text tone="soft">
        „{result.phrase}” {inEpisodesLabel(result.episodeCount)}.{" "}
        <Text tone="accent" weight="semibold" onPress={() => nav.search(phrase)} accessibilityRole="link">
          Zobacz momenty
        </Text>
      </Text>
      {byYear ? (
        <CounterYearChart byYear={byYear} />
      ) : (
        <Text size={13} tone="dim" style={styles.note}>
          Rozkład na lata mamy dla 30 najczęstszych fraz z listy niżej.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  result: { paddingVertical: 20, gap: 4 },
  headline: { flexDirection: "row", alignItems: "baseline", gap: 6, flexWrap: "wrap" },
  big: { letterSpacing: -1.3, lineHeight: 52 },
  note: { marginTop: 8 },
});
