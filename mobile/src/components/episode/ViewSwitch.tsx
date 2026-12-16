import SegmentedControl from "@expo/ui/community/segmented-control";

export type EpisodeView = "topics" | "quotes" | "transcript";

const LABELS: Record<EpisodeView, string> = {
  topics: "Tematy",
  quotes: "Cytaty",
  transcript: "Transkrypcja",
};

const VIEWS = Object.keys(LABELS) as EpisodeView[];

export function ViewSwitch({ value, onChange }: { value: EpisodeView; onChange: (view: EpisodeView) => void }) {
  return (
    <SegmentedControl
      values={VIEWS.map((view) => LABELS[view])}
      selectedIndex={VIEWS.indexOf(value)}
      onChange={(event) => onChange(VIEWS[event.nativeEvent.selectedSegmentIndex])}
      accessibilityLabel="Widok odcinka"
    />
  );
}
