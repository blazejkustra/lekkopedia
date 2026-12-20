import { useState } from "react";
import { Platform, StyleSheet, Switch, TextInput, View } from "react-native";
import type { VaultKind } from "@/data/types";
import { fonts, useColors, type Colors } from "@/theme";
import { Button } from "./Button";
import SegmentedControl from "./SegmentedControl";
import { Text } from "./Text";
import { VAULT_KIND_LABELS } from "./VaultGallery";

const KINDS = Object.keys(VAULT_KIND_LABELS) as VaultKind[];

function FieldLabel({ label, optional = false }: { label: string; optional?: boolean }) {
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

type FieldProps = { label: string; optional?: boolean; value: string; onChange: (text: string) => void; placeholder: string; maxLength: number };

function Field({ label, optional, value, onChange, placeholder, maxLength }: FieldProps) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <FieldLabel label={label} optional={optional} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.ink2}
        cursorColor={colors.ink}
        selectionColor={colors.ink}
        maxLength={maxLength}
        accessibilityLabel={label}
        style={[styles.input, { borderColor: colors.ink, color: colors.ink, backgroundColor: colors.page, fontFamily: fonts.regular }]}
      />
    </View>
  );
}

function androidThumbColor(colors: Colors) {
  return Platform.OS === "android" ? colors.page : undefined;
}

export function VaultForm() {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<VaultKind>("meme");
  const [rights, setRights] = useState(false);
  return (
    <View style={[styles.form, { borderTopColor: colors.ink }]}>
      <View style={styles.head}>
        <Text variant="h2" accessibilityRole="header">
          Dorzuć coś do skarbca
        </Text>
        <Text variant="meta" tone="ink2">
          Każde zgłoszenie oglądamy przed publikacją. Widać tylko zatwierdzone.
        </Text>
      </View>
      <View style={[styles.drop, { borderColor: colors.ink }]}>
        <Text style={styles.center}>Obrazek wybierzesz na stronie. PNG, JPG, WebP albo GIF, do 5 MB.</Text>
      </View>
      <Field label="Tytuł" value={title} onChange={setTitle} placeholder="Na przykład: Pani Kasia w 2026" maxLength={80} />
      <View style={styles.field}>
        <FieldLabel label="Rodzaj" />
        <SegmentedControl
          values={KINDS.map((value) => VAULT_KIND_LABELS[value])}
          selectedIndex={KINDS.indexOf(kind)}
          onChange={(event) => setKind(KINDS[event.nativeEvent.selectedSegmentIndex])}
          accessibilityLabel="Rodzaj"
        />
      </View>
      <Field label="Podpis autora" optional value={author} onChange={setAuthor} placeholder="nick albo imię" maxLength={40} />
      <View style={styles.check}>
        <Switch
          value={rights}
          onValueChange={setRights}
          trackColor={{ true: colors.ink, false: colors.line }}
          ios_backgroundColor={colors.line}
          thumbColor={androidThumbColor(colors)}
          accessibilityLabel="To moja praca albo mam zgodę autora na publikację."
        />
        <Text style={styles.checkText}>To moja praca albo mam zgodę autora na publikację.</Text>
      </View>
      <Button label="Wyślij do moderacji" onPress={() => undefined} disabled />
      <Text variant="meta" tone="ink2">
        Wysyłanie jest wyłączone w aplikacji: archiwum jest tu tylko do czytania. Memy i fan-arty wrzucisz na lekkopedia.blazejkustra.com/skarbiec.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { borderTopWidth: 2, paddingTop: 24, gap: 20, marginTop: 64 },
  head: { gap: 8 },
  drop: { borderWidth: 2, minHeight: 160, padding: 16, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center" },
  field: { gap: 8 },
  input: { borderWidth: 2, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
  check: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  checkText: { flex: 1 },
});
