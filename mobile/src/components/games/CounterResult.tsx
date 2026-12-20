import { StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Loading } from "@/components/Screen";
import { Text } from "@/components/Text";
import { usePhraseCount } from "@/data/content";
import type { PhraseStat } from "@/data/types";
import { countLabel, inEpisodesLabel } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { YearChart } from "@/components/charts/YearChart";
import { TextLink } from "@/components/Button";

type PhraseCount = NonNullable<ReturnType<typeof usePhraseCount>>;

function timesLabel(count: number) {
  return countLabel(count, "raz", "razy", "razy");
}

function foldPhrase(value: string) {
  return value.trim().toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
}

const FIRST_YEAR = 2011;

function firstYearSaid(byYear: PhraseStat["byYear"]) {
  const years = byYear.filter((item) => item.count > 0).map((item) => item.year);
  return years.length > 0 ? Math.min(...years) : FIRST_YEAR;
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
        <Text>W transkrypcjach nie ma „{phrase}”. Napisy są automatyczne, więc spróbuj krótszej wersji.</Text>
      </ChlopaNieMa>
    );
  }
  const byYear = yearsFor(phrase, result, top);
  return (
    <View style={styles.result} accessibilityLabel="Wynik">
      <View style={styles.headline} accessibilityRole="header">
        {result.capped && <Text tone="ink2">co najmniej</Text>}
        <Text variant="display">{timesLabel(result.segmentCount)}</Text>
      </View>
      <Text>
        „{result.phrase}” {inEpisodesLabel(result.episodeCount)}.
      </Text>
      <TextLink label="Zobacz momenty" onPress={() => nav.search(phrase)} />
      <View style={styles.chart}>
        {byYear ? (
          <YearChart
            counts={new Map(byYear.map((item) => [item.year, item.count]))}
            from={firstYearSaid(byYear)}
            label="Ile razy padło w kolejnych latach"
          />
        ) : (
          <Text variant="meta" tone="ink2">
            Rozkład na lata mamy dla 30 najczęstszych fraz z listy niżej.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { paddingTop: 32, gap: 4 },
  headline: { flexDirection: "row", alignItems: "baseline", columnGap: 8, flexWrap: "wrap" },
  chart: { marginTop: 16 },
});
