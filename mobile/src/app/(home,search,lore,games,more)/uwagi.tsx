import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { FormStatusLine, type FormStatus } from "@/components/FormStatus";
import { Lead, Screen } from "@/components/Screen";
import { useFeedbackSubmit } from "@/data/content";
import { convexErrorMessage } from "@/lib/convexError";

const MIN_TEXT = 5;
const MAX_TEXT = 2000;

export default function Feedback() {
  const submit = useFeedbackSubmit();
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<FormStatus>({ kind: "idle" });

  const send = async () => {
    setStatus({ kind: "sending" });
    try {
      await submit(text.trim(), contact);
      setStatus({ kind: "sent" });
      setText("");
      setContact("");
    } catch (error) {
      setStatus({ kind: "error", message: convexErrorMessage(error) });
    }
  };

  const ready = text.trim().length >= MIN_TEXT && status.kind !== "sending";
  return (
    <Screen testID="feedback-screen">
      <Stack.Screen options={{ title: "Zgłoś uwagę" }} />
      <Lead>Literówka w transkrypcji, brakujące hasło, coś nie działa? Napisz, poprawię.</Lead>
      <View style={styles.fields}>
        <Field label="Uwaga" value={text} onChange={setText} placeholder="Co poprawić?" maxLength={MAX_TEXT} multiline testID="feedback-text" />
        <Field label="Kontakt" optional value={contact} onChange={setContact} placeholder="e-mail, jeśli chcesz odpowiedź" maxLength={120} />
        <Button label={status.kind === "sending" ? "Wysyłam…" : "Wyślij"} onPress={send} disabled={!ready} testID="feedback-submit" />
        <FormStatusLine status={status} sentMessage="Dzięki, dotarło. Przeczytam każde zgłoszenie." />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 20 },
});
