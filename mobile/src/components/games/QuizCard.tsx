import * as Haptics from "expo-haptics";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { useNav } from "@/lib/nav";
import { useColors, type Colors } from "@/theme";
import { QuizButton } from "./QuizButton";
import type { Option, Question } from "./QuizQuestions";

type Reveal = "idle" | "correct" | "wrong" | "faded";

function revealOf(option: Option, chosen: Option | null): Reveal {
  if (!chosen) {
    return "idle";
  }
  if (option.correct) {
    return "correct";
  }
  return option === chosen ? "wrong" : "faded";
}

function borderFor(reveal: Reveal, colors: Colors) {
  if (reveal === "correct") {
    return colors.good;
  }
  return reveal === "wrong" ? colors.bad : colors.line;
}

function pairs<T>(items: T[]) {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += 2) {
    rows.push(items.slice(index, index + 2));
  }
  return rows;
}

function RevealMark({ reveal }: { reveal: Reveal }) {
  const colors = useColors();
  if (reveal === "correct") {
    return <SymbolView name={{ ios: "checkmark.circle.fill", android: "check_circle" }} tintColor={colors.good} size={22} />;
  }
  if (reveal === "wrong") {
    return <SymbolView name={{ ios: "xmark.circle.fill", android: "cancel" }} tintColor={colors.bad} size={22} />;
  }
  return null;
}

type OptionButtonProps = { option: Option; chosen: Option | null; onChoose: (option: Option) => void };

function OptionButton({ option, chosen, onChoose }: OptionButtonProps) {
  const colors = useColors();
  const reveal = revealOf(option, chosen);
  const marked = reveal === "correct" || reveal === "wrong";
  return (
    <Pressable
      onPress={() => onChoose(option)}
      disabled={chosen !== null}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityState={{ disabled: chosen !== null, selected: option === chosen }}
      style={({ pressed }) => [
        option.thumb ? styles.thumbOption : styles.option,
        {
          backgroundColor: colors.panel,
          borderColor: pressed ? colors.accent : borderFor(reveal, colors),
          borderWidth: marked ? 2 : 1,
          opacity: reveal === "faded" ? 0.45 : 1,
        },
      ]}
    >
      {option.thumb && <Thumb videoId={option.thumb.videoId} title={option.thumb.title} />}
      <View style={styles.optionBody}>
        <Text size={option.thumb ? 14 : 16} weight={marked ? "semibold" : "regular"} style={styles.optionLabel}>
          {option.label}
        </Text>
        <RevealMark reveal={reveal} />
      </View>
    </Pressable>
  );
}

function Options({ question, chosen, onChoose }: { question: Question; chosen: Option | null; onChoose: (option: Option) => void }) {
  const withThumbs = question.options.some((option) => option.thumb);
  if (!withThumbs) {
    return (
      <View style={styles.options}>
        {question.options.map((option) => (
          <OptionButton key={option.key} option={option} chosen={chosen} onChoose={onChoose} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.options}>
      {pairs(question.options).map((row) => (
        <View key={row[0].key} style={styles.thumbRow}>
          {row.map((option) => (
            <OptionButton key={option.key} option={option} chosen={chosen} onChoose={onChoose} />
          ))}
        </View>
      ))}
    </View>
  );
}

type AfterProps = { question: Question; chosen: Option; onNext: () => void; onShown: () => void };

function After({ question, chosen, onNext, onShown }: AfterProps) {
  const nav = useNav();
  const { explanation } = question;
  return (
    <View style={styles.after} onLayout={onShown}>
      <Text weight="bold" size={20} tone={chosen.correct ? "good" : "bad"}>
        {chosen.correct ? "Dobrze." : "Pudło."}
      </Text>
      <Text size={15} tone="soft">
        {explanation.text}
      </Text>
      <Pressable onPress={() => nav.episode(explanation.videoId, explanation.startSeconds)} accessibilityRole="link" hitSlop={6}>
        {({ pressed }) => (
          <Text size={15} tone="accent" weight="semibold" style={{ opacity: pressed ? 0.6 : 1 }}>
            Zobacz ten moment: {explanation.label}
          </Text>
        )}
      </Pressable>
      <View style={styles.next}>
        <QuizButton label="Dalej" icon={{ ios: "arrow.right", android: "arrow_forward" }} onPress={onNext} />
      </View>
    </View>
  );
}

type QuizCardProps = { question: Question; onAnswer: (correct: boolean) => void; onReveal: () => void };

export function QuizCard({ question, onAnswer, onReveal }: QuizCardProps) {
  const colors = useColors();
  const [chosen, setChosen] = useState<Option | null>(null);
  const choose = (option: Option) => {
    Haptics.notificationAsync(option.correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
    setChosen(option);
  };
  return (
    <View style={[styles.card, { borderTopColor: colors.text }]}>
      <Text weight="bold" size={22} style={styles.prompt} accessibilityRole="header">
        {question.prompt}
      </Text>
      {question.detailThumb && <Thumb videoId={question.detailThumb.videoId} title={question.detailThumb.title} large />}
      {question.detail && (
        <Text weight="semibold" size={19}>
          {question.detail}
        </Text>
      )}
      <Options question={question} chosen={chosen} onChoose={choose} />
      {chosen && <After question={question} chosen={chosen} onNext={() => onAnswer(chosen.correct)} onShown={onReveal} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderTopWidth: 2, paddingTop: 16, gap: 12 },
  prompt: { letterSpacing: -0.3 },
  options: { gap: 10, marginTop: 4 },
  option: { minHeight: 56, justifyContent: "center", borderRadius: 12, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 12 },
  thumbOption: { flex: 1, gap: 8, borderRadius: 12, borderCurve: "continuous", padding: 8 },
  thumbRow: { flexDirection: "row", gap: 10 },
  optionBody: { flexDirection: "row", alignItems: "center", gap: 10 },
  optionLabel: { flex: 1 },
  after: { gap: 8, paddingTop: 6 },
  next: { flexDirection: "row", marginTop: 8 },
});
