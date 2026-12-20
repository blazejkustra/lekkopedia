import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Loading } from "@/components/Screen";
import { Text } from "@/components/Text";
import { newSeed } from "@/lib/random";
import { QuizCard } from "./QuizCard";
import { QUESTION_COUNT, useEasyQuestion, useHardQuestion, type Difficulty } from "./QuizHooks";
import type { Question } from "./QuizQuestions";
import { QuizResult } from "./QuizResult";

type ScrollHandlers = { onReveal: () => void; onAdvance: () => void };

type QuestionProps = { index: number; seed: number; onAnswer: (correct: boolean) => void; onReveal: () => void };

function LoadedQuestion({ question, index, seed, onAnswer, onReveal }: QuestionProps & { question: Question | undefined }) {
  if (!question) {
    return <Loading />;
  }
  return <QuizCard key={`${seed}-${index}`} question={question} onAnswer={onAnswer} onReveal={onReveal} />;
}

function EasyQuestion(props: QuestionProps) {
  return <LoadedQuestion {...props} question={useEasyQuestion(props.index, props.seed)} />;
}

function HardQuestion(props: QuestionProps) {
  return <LoadedQuestion {...props} question={useHardQuestion(props.index, props.seed)} />;
}

function Progress({ index, score }: { index: number; score: number }) {
  return (
    <Text variant="meta" tone="ink2">
      Pytanie {index + 1} z {QUESTION_COUNT}, wynik {score}
    </Text>
  );
}

export function QuizRun({ difficulty, onReveal, onAdvance }: { difficulty: Difficulty } & ScrollHandlers) {
  const [seed, setSeed] = useState(newSeed);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const answer = (correct: boolean) => {
    setScore(score + (correct ? 1 : 0));
    setIndex(index + 1);
    onAdvance();
  };
  const restart = () => {
    setSeed(newSeed());
    setIndex(0);
    setScore(0);
    onAdvance();
  };
  if (index >= QUESTION_COUNT) {
    return <QuizResult score={score} onRestart={restart} />;
  }
  const Question = difficulty === "easy" ? EasyQuestion : HardQuestion;
  return (
    <View style={styles.run}>
      <Progress index={index} score={score} />
      <Question index={index} seed={seed} onAnswer={answer} onReveal={onReveal} />
    </View>
  );
}

const styles = StyleSheet.create({
  run: { gap: 12 },
});
