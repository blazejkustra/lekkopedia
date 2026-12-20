import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { usePhrasesTop } from "@/data/content";
import type { PhraseStat } from "@/data/types";
import { countLabel } from "@/lib/format";
import { paths, useNav } from "@/lib/nav";
import { Rows } from "./Section";
import { Text } from "./Text";

function GameRow({ path, title, children }: { path: string; title: string; children: ReactNode }) {
  const nav = useNav();
  return (
    <Pressable onPress={() => nav.push(path)} accessibilityRole="link" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text variant="h3" underline>
        {title}
      </Text>
      <Text>{children}</Text>
    </Pressable>
  );
}

function CounterText({ phrase }: { phrase: PhraseStat | undefined }) {
  if (!phrase) {
    return <>Policz dowolną frazę we wszystkich odcinkach.</>;
  }
  return (
    <>
      „{phrase.phrase}” padło <Text weight="bold">{countLabel(phrase.count, "raz", "razy", "razy")}</Text>. Policz swoją frazę.
    </>
  );
}

function useTopPhrase() {
  const phrases = usePhrasesTop();
  return phrases ? [...phrases].sort((a, b) => b.count - a.count)[0] : undefined;
}

export function GameTeasers() {
  const topPhrase = useTopPhrase();
  return (
    <Rows>
      <GameRow path={paths.random()} title="Losuj moment">
        Jedna przypadkowa minuta z archiwum. Kręć, aż trafi się perełka.
      </GameRow>
      <GameRow path={paths.higherLower()} title="Wyżej czy niżej">
        Który odcinek obejrzało więcej osób?
      </GameRow>
      <GameRow path={paths.quiz()} title="Jesteś prawdziwym fanem LS?">
        Dziesięć pytań, łatwych albo trudnych. Pani Kasia zdałaby za pierwszym razem.
      </GameRow>
      <GameRow path={paths.counter(topPhrase?.phrase)} title="Ile razy padło">
        <CounterText phrase={topPhrase} />
      </GameRow>
    </Rows>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 12, gap: 4 },
  pressed: { opacity: 0.6 },
});
