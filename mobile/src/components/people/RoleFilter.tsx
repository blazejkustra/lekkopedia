import { Host, Picker, Text } from "@expo/ui/swift-ui";
import { pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { useColorScheme } from "react-native";
import { ROLE_LABELS, type RoleFilterValue } from "./roles";

const OPTIONS: Array<{ value: RoleFilterValue; label: string }> = [
  { value: "all", label: "wszyscy" },
  { value: "host", label: ROLE_LABELS.host },
  { value: "guest", label: ROLE_LABELS.guest },
  { value: "mentioned", label: ROLE_LABELS.mentioned },
];

type RoleFilterProps = { value: RoleFilterValue; onChange: (value: RoleFilterValue) => void };

export function RoleFilter({ value, onChange }: RoleFilterProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <Host matchContents={{ vertical: true }} colorScheme={scheme} style={{ width: "100%" }}>
      <Picker<RoleFilterValue> selection={value} onSelectionChange={onChange} modifiers={[pickerStyle("segmented")]}>
        {OPTIONS.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
