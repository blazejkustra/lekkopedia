import SegmentedControl from "@expo/ui/community/segmented-control";
import { Stack } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { QuizRun } from "@/components/games/QuizRun";
import type { Difficulty } from "@/components/games/QuizHooks";
import { Text } from "@/components/Text";
import { gutter, useColors } from "@/theme";

const DIFFICULTIES: Difficulty[] = ["easy", "hard"];

const DIFFICULTY_COPY: Record<Difficulty, { tab: string; lead: string }> = {
  easy: { tab: "Łatwy", lead: "Dziesięć pytań o hasła, cytaty i odcinki, które zna każdy widz. Bez googlowania, chłop patrzy." },
  hard: { tab: "Trudny", lead: "Cytaty z dowolnych odcinków i dokładne lata. Dla tych, co oglądają od 2011 roku." },
};

export default function QuizScreen() {
  const colors = useColors();
  const scroll = useRef<ScrollViewInstance>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const scrollToEnd = () => scroll.current?.scrollToEnd({ animated: true });
  const scrollToTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  return (
    <ScrollView ref={scroll} style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: "Quiz dla fanów" }} />
      <View style={styles.intro}>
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
  content: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 120, gap: 20 },
  intro: { gap: 12 },
  title: { letterSpacing: -0.6, lineHeight: 34 },
});
