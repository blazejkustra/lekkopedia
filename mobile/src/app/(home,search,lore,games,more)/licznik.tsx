import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { CounterPhraseRow } from "@/components/games/CounterPhraseRow";
import { CounterResult } from "@/components/games/CounterResult";
import { Label } from "@/components/Section";
import { Text } from "@/components/Text";
import { useDebounced } from "@/data/archive";
import { usePhrasesTop } from "@/data/content";
import { fonts, gutter, useColors } from "@/theme";

function useInitialPhrase() {
  const { fraza } = useLocalSearchParams<{ fraza?: string }>();
  const [phrase, setPhrase] = useState(fraza ?? "");
  useEffect(() => {
    if (fraza !== undefined) {
      setPhrase(fraza);
    }
  }, [fraza]);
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

function PhraseField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const colors = useColors();
  return (
    <View style={[styles.field, { backgroundColor: colors.panel, borderColor: colors.line }]}>
      <Text mono size={20} tone="accent">
        /
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="na przykład: okej"
        placeholderTextColor={colors.dim}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel="Fraza"
        selectionColor={colors.accent}
        style={[styles.input, { color: colors.text }]}
      />
    </View>
  );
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
      ref={scroll}
      onScrollBeginDrag={onScrollBeginDrag}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      scrollToOverflowEnabled
    >
      <Stack.Screen options={{ title: "Ile razy padło…", headerLargeTitle: true }} />
      <Text size={17} tone="soft" style={styles.lead}>
        Wpisz frazę, policzymy ją w transkrypcjach wszystkich odcinków.
      </Text>
      <PhraseField value={phrase} onChange={setPhrase} />
      {debounced.length >= 2 && <CounterResult phrase={debounced} top={top} />}
      <Label>Najczęstsze</Label>
      <View style={[styles.list, { borderTopColor: colors.line }]}>
        {sorted.map((item) => (
          <CounterPhraseRow key={item.slug} item={item} onPress={() => choose(item.phrase)} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 48 },
  lead: { paddingTop: 4, paddingBottom: 16 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 17, paddingVertical: 14 },
  list: { borderTopWidth: StyleSheet.hairlineWidth },
});
