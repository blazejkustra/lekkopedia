import { Text } from "./Text";

export type FormStatus = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

export function FormStatusLine({ status, sentMessage }: { status: FormStatus; sentMessage: string }) {
  if (status.kind === "idle" || status.kind === "sending") {
    return null;
  }
  const sent = status.kind === "sent";
  return (
    <Text tone={sent ? "good" : "bad"} accessibilityRole="alert">
      {sent ? sentMessage : status.message}
    </Text>
  );
}
