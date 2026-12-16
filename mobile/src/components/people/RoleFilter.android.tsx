import { Chip, Chips } from "@/components/Chip";
import { ROLE_OPTIONS, type RoleFilterValue } from "./roles";

type RoleFilterProps = { value: RoleFilterValue; onChange: (value: RoleFilterValue) => void };

export function RoleFilter({ value, onChange }: RoleFilterProps) {
  return (
    <Chips>
      {ROLE_OPTIONS.map((option) => (
        <Chip key={option.value} label={option.label} selected={option.value === value} onPress={() => onChange(option.value)} />
      ))}
    </Chips>
  );
}
