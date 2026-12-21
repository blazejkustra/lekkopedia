import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { CounterPhraseRow } from "@/components/games/CounterPhraseRow";
import { CounterResult } from "@/components/games/CounterResult";
import { CaptionField } from "@/components/CaptionField";
import { Lead } from "@/components/Screen";
import { Rows, SectionHead } from "@/components/Section";
import { useDebounced } from "@/data/archive";
import { foldForSearch } from "@/lib/excerpt";
import { usePhrasesTop } from "@/data/content";
import { gutter, useColors } from "@/theme";

function useInitialPhrase() {
  const { fraza } = useLocalSearchParams<{ fraza?: string }>();
  const [phrase, setPhrase] = useState(fraza ?? "");
  const [linkedPhrase, setLinkedPhrase] = useState(fraza);
  if (fraza !== linkedPhrase) {
    setLinkedPhrase(fraza);
    if (fraza !== undefined) {
      setPhrase(fraza);
    }
  }
  return [phrase, setPhrase] as const;
}

/** The header inset makes the resting offset negative; the first drag always starts from it. */
function useScrollToTop() {
  const scroll = useRef<ScrollViewInstance>(null);
  const restingOffset = useRef<number | null>(null);
  const onScrollBeginDrag = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    restingOffset.current ??= event.nativeEvent.contentOffset.y;
  };
  const scrollToTop = () => {
    if (restingOffset.current !== null) {
      scroll.current?.scrollTo({ y: restingOffset.current, animated: true });
    }
  };
  return { scroll, onScrollBeginDrag, scrollToTop };
}

function samePhrase(a: string, b: string) {
  return foldForSearch(a.trim()) === foldForSearch(b.trim());
}

export default function PhraseCounter() {
  const colors = useColors();
  const { scroll, onScrollBeginDrag, scrollToTop } = useScrollToTop();
  const [phrase, setPhrase] = useInitialPhrase();
  const debounced = useDebounced(phrase, 300).trim();
  const top = usePhrasesTop();
  const sorted = useMemo(() => [...(top ?? [])].sort((a, b) => b.count - a.count), [top]);

  const choose = (next: string) => {
    Haptics.selectionAsync();
    setPhrase(next);
    scrollToTop();
  };

  return (
    <ScrollView
      testID="counter-screen"
      ref={scroll}
      onScrollBeginDrag={onScrollBeginDrag}
      style={{ backgroundColor: colors.page }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      scrollToOverflowEnabled
    >
      <Stack.Screen options={{ title: "Ile razy padło…", headerLargeTitle: true }} />
      <Lead>Wpisz frazę, policzymy ją w transkrypcjach wszystkich odcinków.</Lead>
      <CaptionField
        value={phrase}
        onChange={setPhrase}
        onSubmit={Keyboard.dismiss}
        placeholder="na przykład: okej"
        label="Fraza do policzenia"
        submitLabel="Policz"
      />
      {debounced.length >= 2 && <CounterResult phrase={debounced} top={top} />}
      <View style={styles.top}>
        <SectionHead title="Najczęstsze" />
        <Rows>
          {sorted.map((item) => (
            <CounterPhraseRow key={item.slug} item={item} selected={samePhrase(item.phrase, debounced)} onPress={() => choose(item.phrase)} />
          ))}
        </Rows>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 64 },
  top: { marginTop: 48 },
});
