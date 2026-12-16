import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useColorScheme } from "react-native";

export type EpisodeView = "topics" | "quotes" | "transcript";

const LABELS: Record<EpisodeView, string> = {
  topics: "Tematy",
  quotes: "Cytaty",
  transcript: "Transkrypcja",
};

const VIEWS = Object.keys(LABELS) as EpisodeView[];

export function ViewSwitch({ value, onChange }: { value: EpisodeView; onChange: (view: EpisodeView) => void }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme} style={{ width: "100%" }}>
      <Picker<EpisodeView> selection={value} onSelectionChange={onChange} modifiers={[pickerStyle("segmented")]}>
        {VIEWS.map((view) => (
          <Text key={view} modifiers={[tag(view)]}>
            {LABELS[view]}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
