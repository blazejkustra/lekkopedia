import { useState } from "react";
import { Platform, Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import type { VaultKind } from "@/data/types";
import { fonts, useColors, type Colors } from "@/theme";
import { Segmented } from "./Segmented";
import { Text } from "./Text";
import { VAULT_KIND_LABELS } from "./VaultGallery";

const KIND_OPTIONS = (Object.keys(VAULT_KIND_LABELS) as VaultKind[]).map((value) => ({ value, label: VAULT_KIND_LABELS[value] }));

function Field({ label, value, onChange, placeholder, maxLength }: { label: string; value: string; onChange: (text: string) => void; placeholder: string; maxLength: number }) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Text size={14} tone="soft">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.dim}
        cursorColor={colors.accent}
        selectionHandleColor={colors.accent}
        maxLength={maxLength}
        style={[styles.input, { borderColor: colors.line, color: colors.text, backgroundColor: colors.bg, fontFamily: fonts.regular }]}
      />
    </View>
  );
}

function androidThumbColor(on: boolean, colors: Colors) {
  if (Platform.OS !== "android") {
    return undefined;
  }
  return on ? colors.accentInk : colors.bg;
}

export function VaultForm() {
  const colors = useColors();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<VaultKind>("meme");
  const [rights, setRights] = useState(false);
  return (
    <View style={[styles.form, { backgroundColor: colors.panel }]}>
      <Text weight="bold" size={22}>
        Dorzuć coś do skarbca
      </Text>
      <Text size={14} tone="dim">
        Każde zgłoszenie oglądamy przed publikacją. Widać tylko zatwierdzone.
      </Text>
      <View style={[styles.drop, { borderColor: colors.line }]}>
        <Text size={14} tone="dim" style={styles.center}>
          Wybieranie obrazka działa na stronie. Do 5 MB.
        </Text>
      </View>
      <Field label="Tytuł" value={title} onChange={setTitle} placeholder="Na przykład: Pani Kasia w 2026" maxLength={80} />
      <View style={styles.field}>
        <Text size={14} tone="soft">
          Rodzaj
        </Text>
        <Segmented options={KIND_OPTIONS} value={kind} onChange={setKind} />
      </View>
      <Field label="Podpis autora (opcjonalnie)" value={author} onChange={setAuthor} placeholder="nick albo imię" maxLength={40} />
      <View style={styles.check}>
        <Switch value={rights} onValueChange={setRights} trackColor={{ true: colors.accent }} thumbColor={androidThumbColor(rights, colors)} />
        <Text size={14} style={styles.checkText}>
          To moja praca albo mam zgodę autora na publikację.
        </Text>
      </View>
      <Pressable disabled style={[styles.submit, { backgroundColor: colors.accent }]} accessibilityState={{ disabled: true }}>
        <Text weight="semibold" style={{ color: colors.accentInk }}>
          Wyślij do moderacji
        </Text>
      </Pressable>
      <Text size={13} tone="dim">
        Wysyłanie jest wyłączone w aplikacji: archiwum jest tu tylko do czytania. Memy i fan-arty wrzucisz na lekkopedia.blazejkustra.com/skarbiec.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { borderRadius: 16, borderCurve: "continuous", padding: 18, gap: 14, marginTop: 32 },
  drop: { borderWidth: 1, borderStyle: "dashed", borderRadius: 12, padding: 24 },
  center: { textAlign: "center" },
  field: { gap: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  check: { flexDirection: "row", alignItems: "center", gap: 12 },
  checkText: { flex: 1 },
  submit: { alignItems: "center", borderRadius: 10, paddingVertical: 12, opacity: 0.5 },
});
