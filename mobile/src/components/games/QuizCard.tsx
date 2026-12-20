import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, TextLink } from "@/components/Button";
import { Spoken } from "@/components/Caption";
import { Text } from "@/components/Text";
import { Thumb } from "@/components/Thumb";
import { useNav } from "@/lib/nav";
import { useColors, type Colors } from "@/theme";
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
  return reveal === "wrong" ? colors.bad : colors.ink;
}

const REVEAL_LABELS: Partial<Record<Reveal, { text: string; tone: "good" | "bad" }>> = {
  correct: { text: "Dobra odpowiedź", tone: "good" },
  wrong: { text: "Twoja odpowiedź", tone: "bad" },
};

function pairs<T>(items: T[]) {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += 2) {
    rows.push(items.slice(index, index + 2));
  }
  return rows;
}

type OptionButtonProps = { option: Option; chosen: Option | null; onChoose: (option: Option) => void };

function OptionButton({ option, chosen, onChoose }: OptionButtonProps) {
  const colors = useColors();
  const reveal = revealOf(option, chosen);
  const mark = REVEAL_LABELS[reveal];
  return (
    <Pressable
      testID="quiz-option"
      onPress={() => onChoose(option)}
      disabled={chosen !== null}
      accessibilityRole="button"
      accessibilityLabel={mark ? `${option.label}, ${mark.text}` : option.label}
      accessibilityState={{ disabled: chosen !== null, selected: option === chosen }}
      style={[option.thumb ? styles.thumbOption : styles.option, { borderColor: borderFor(reveal, colors), opacity: reveal === "faded" ? 0.4 : 1 }]}
    >
      {({ pressed }) => (
        <>
          {option.thumb && <Thumb videoId={option.thumb.videoId} title={option.thumb.title} />}
          <Text variant={option.thumb ? "meta" : "body"} underline={pressed}>
            {option.label}
          </Text>
          {mark && (
            <Text variant="meta" weight="bold" tone={mark.tone}>
              {mark.text}
            </Text>
          )}
        </>
      )}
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
      <Text variant="h3" tone={chosen.correct ? "good" : "bad"}>
        {chosen.correct ? "Dobrze." : "Pudło."}
      </Text>
      <Text>{explanation.text}</Text>
      <TextLink label={`Zobacz ten moment: ${explanation.label}`} onPress={() => nav.episode(explanation.videoId, explanation.startSeconds)} />
      <Button testID="quiz-next" label="Dalej" onPress={onNext} style={styles.next} />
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
    <View style={[styles.card, { borderTopColor: colors.ink }]}>
      <Text variant="h2" accessibilityRole="header">
        {question.prompt}
      </Text>
      {question.detailThumb && <Thumb videoId={question.detailThumb.videoId} title={question.detailThumb.title} large />}
      {question.quote && <Spoken text={question.quote} />}
      {question.detail && <Text variant="h3">{question.detail}</Text>}
      <Options question={question} chosen={chosen} onChoose={choose} />
      {chosen && <After question={question} chosen={chosen} onNext={() => onAnswer(chosen.correct)} onShown={onReveal} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderTopWidth: 2, paddingTop: 24, gap: 16 },
  options: { gap: 8, marginTop: 8 },
  option: { minHeight: 48, justifyContent: "center", borderWidth: 2, paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
  thumbOption: { flex: 1, gap: 8, borderWidth: 2, padding: 8 },
  thumbRow: { flexDirection: "row", gap: 8 },
  after: { gap: 12, marginTop: 8 },
  next: { alignSelf: "flex-start" },
});
