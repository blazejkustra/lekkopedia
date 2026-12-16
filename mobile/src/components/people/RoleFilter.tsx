import SegmentedControl from "@/components/SegmentedControl";
import { ROLE_OPTIONS, type RoleFilterValue } from "./roles";

type RoleFilterProps = { value: RoleFilterValue; onChange: (value: RoleFilterValue) => void };

export function RoleFilter({ value, onChange }: RoleFilterProps) {
  return (
    <SegmentedControl
      values={ROLE_OPTIONS.map((option) => option.label)}
      selectedIndex={ROLE_OPTIONS.findIndex((option) => option.value === value)}
      onChange={(event) => onChange(ROLE_OPTIONS[event.nativeEvent.selectedSegmentIndex].value)}
      accessibilityLabel="Rola"
    />
  );
}
