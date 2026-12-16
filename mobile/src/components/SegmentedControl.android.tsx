import type { SegmentedControlProps } from "@expo/ui/community/segmented-control";
import { Host, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from "@expo/ui/jetpack-compose";
import { fonts, useColors, type Colors } from "@/theme";

function buttonColors(colors: Colors) {
  return {
    activeContainerColor: colors.accent,
    activeContentColor: colors.accentInk,
    activeBorderColor: colors.line,
    inactiveContainerColor: colors.bg,
    inactiveContentColor: colors.text,
    inactiveBorderColor: colors.line,
  };
}

export default function SegmentedControl({ values = [], selectedIndex, enabled = true, onChange, onValueChange, style }: SegmentedControlProps) {
  const colors = useColors();
  const select = (index: number) => {
    const value = values[index];
    onValueChange?.(value);
    onChange?.({ nativeEvent: { selectedSegmentIndex: index, value } });
  };
  return (
    <Host matchContents={{ vertical: true }} style={style}>
      <SingleChoiceSegmentedButtonRow>
        {values.map((label, index) => (
          <SegmentedButton key={label} selected={index === selectedIndex} enabled={enabled} colors={buttonColors(colors)} onClick={() => select(index)}>
            <SegmentedButton.Label>
              <Text maxLines={1} overflow="ellipsis" style={{ fontFamily: fonts.medium, fontSize: 13 }}>
                {label}
              </Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
