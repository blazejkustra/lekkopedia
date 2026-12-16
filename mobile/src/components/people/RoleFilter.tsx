import SegmentedControl from "@expo/ui/community/segmented-control";
import { ROLE_LABELS, type RoleFilterValue } from "./roles";

const OPTIONS: Array<{ value: RoleFilterValue; label: string }> = [
  { value: "all", label: "wszyscy" },
  { value: "host", label: ROLE_LABELS.host },
  { value: "guest", label: ROLE_LABELS.guest },
  { value: "mentioned", label: ROLE_LABELS.mentioned },
];

type RoleFilterProps = { value: RoleFilterValue; onChange: (value: RoleFilterValue) => void };

export function RoleFilter({ value, onChange }: RoleFilterProps) {
  return (
    <SegmentedControl
      values={OPTIONS.map((option) => option.label)}
      selectedIndex={OPTIONS.findIndex((option) => option.value === value)}
      onChange={(event) => onChange(OPTIONS[event.nativeEvent.selectedSegmentIndex].value)}
      accessibilityLabel="Rola"
    />
  );
}
