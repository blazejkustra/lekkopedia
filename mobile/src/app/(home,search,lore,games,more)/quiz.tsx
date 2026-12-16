import SegmentedControl from "@expo/ui/community/segmented-control";
import { Stack } from "expo-router";
import { useRef, useState, type RefObject } from "react";
import { ScrollView, StyleSheet, View, type HostInstance, type ScrollViewInstance } from "react-native";
import { QuizRun } from "@/components/games/QuizRun";
import type { Difficulty } from "@/components/games/QuizHooks";
import { Text } from "@/components/Text";
import { gutter, useColors } from "@/theme";

const CONTENT_TOP = 12;

const DIFFICULTIES: Difficulty[] = ["easy", "hard"];

const DIFFICULTY_COPY: Record<Difficulty, { tab: string; lead: string }> = {
  easy: { tab: "Łatwy", lead: "Dziesięć pytań o hasła, cytaty i odcinki, które zna każdy widz. Bez googlowania, chłop patrzy." },
  hard: { tab: "Trudny", lead: "Cytaty z dowolnych odcinków i dokładne lata. Dla tych, co oglądają od 2011 roku." },
};

/** RN's scrollTo ignores the header inset, so the resting offset is measured once before any scrolling. */
function useScrollToTop(scroll: RefObject<ScrollViewInstance | null>) {
  const anchor = useRef<HostInstance>(null);
  const restingOffset = useRef<number | null>(null);
  const measure = () => {
    if (restingOffset.current === null) {
      anchor.current?.measureInWindow((_x, y) => {
        restingOffset.current = CONTENT_TOP - y;
      });
    }
  };
  const scrollToTop = () => scroll.current?.scrollTo({ y: restingOffset.current ?? 0, animated: false });
  return { anchor, measure, scrollToTop };
}

export default function QuizScreen() {
  const colors = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const { anchor, measure, scrollToTop } = useScrollToTop(scroll);
  const scrollToEnd = () => scroll.current?.scrollToEnd({ animated: true });
  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      scrollToOverflowEnabled
    >
      <Stack.Screen options={{ title: "Quiz dla fanów" }} />
      <View ref={anchor} style={styles.intro} onLayout={measure}>
        <Text weight="bold" size={28} style={styles.title} accessibilityRole="header">
          Jesteś prawdziwym fanem LS?
        </Text>
        <Text size={16} tone="soft">
          {DIFFICULTY_COPY[difficulty].lead}
        </Text>
        <SegmentedControl
          values={DIFFICULTIES.map((option) => DIFFICULTY_COPY[option].tab)}
          selectedIndex={DIFFICULTIES.indexOf(difficulty)}
          onChange={(event) => setDifficulty(DIFFICULTIES[event.nativeEvent.selectedSegmentIndex])}
          accessibilityLabel="Poziom trudności"
        />
      </View>
      <QuizRun key={difficulty} difficulty={difficulty} onReveal={scrollToEnd} onAdvance={scrollToTop} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, paddingTop: CONTENT_TOP, paddingBottom: 120, gap: 20 },
  intro: { gap: 12 },
  title: { letterSpacing: -0.6, lineHeight: 34 },
});
