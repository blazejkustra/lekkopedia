import { StyleSheet, TextInput, View } from "react-native";
import { fonts, useColors } from "@/theme";
import { Text } from "./Text";

export function FieldLabel({ label, optional = false }: { label: string; optional?: boolean }) {
  return (
    <Text weight="bold">
      {label}
      {optional && (
        <Text weight="regular" tone="ink2">
          {" "}
          (opcjonalnie)
        </Text>
      )}
    </Text>
  );
}

type FieldProps = {
  label: string;
  optional?: boolean;
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  maxLength: number;
  multiline?: boolean;
  testID?: string;
};

export function Field({ label, optional, value, onChange, placeholder, maxLength, multiline = false, testID }: FieldProps) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <FieldLabel label={label} optional={optional} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.ink2}
        cursorColor={colors.ink}
        selectionColor={colors.ink}
        maxLength={maxLength}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.multiline, { borderColor: colors.ink, color: colors.ink, backgroundColor: colors.page, fontFamily: fonts.regular }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  input: { borderWidth: 2, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
  multiline: { minHeight: 160 },
});
