import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { fonts, type, useColors } from "@/theme";
import { Text } from "./Text";

type SubmitProps = { label: string; onPress: () => void };

function Submit({ label, onPress }: SubmitProps) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.submit, { backgroundColor: colors.yellow }]}>
      {({ pressed }) => (
        <Text weight="bold" underline={pressed} style={{ color: colors.caption }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

type CaptionFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  label: string;
  submitLabel: string;
};

export function CaptionField({ value, onChange, onSubmit, placeholder, label, submitLabel }: CaptionFieldProps) {
  const colors = useColors();
  return (
    <View style={[styles.field, { backgroundColor: colors.caption }]}>
      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.captionInk2}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel={label}
        selectionColor={colors.yellow}
        cursorColor={colors.yellow}
        selectionHandleColor={colors.yellow}
        keyboardAppearance="dark"
        style={[styles.input, { color: colors.captionInk }]}
      />
      <Submit label={submitLabel} onPress={onSubmit} />
    </View>
  );
}

export function CaptionFieldLink({ placeholder, label, submitLabel, onPress }: { placeholder: string; label: string; submitLabel: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="search" accessibilityLabel={label} style={[styles.field, { backgroundColor: colors.caption }]}>
      <Text variant="field" numberOfLines={1} style={[styles.placeholder, { color: colors.captionInk2 }]}>
        {placeholder}
      </Text>
      <View style={[styles.submit, { backgroundColor: colors.yellow }]}>
        <Text weight="bold" style={{ color: colors.caption }}>
          {submitLabel}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", minHeight: 52 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: type.field.fontSize, paddingHorizontal: 16, paddingVertical: 12 },
  placeholder: { flex: 1, alignSelf: "center", paddingHorizontal: 16, paddingVertical: 12 },
  submit: { justifyContent: "center", paddingHorizontal: 20 },
});
