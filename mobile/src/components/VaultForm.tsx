import { Image } from "expo-image";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { useVaultSubmit } from "@/data/content";
import type { LoreEntry, PickedImage, VaultKind } from "@/data/types";
import { convexErrorMessage } from "@/lib/convexError";
import { paths, useNav } from "@/lib/nav";
import { pickImage } from "@/lib/pickImage";
import { rulesAccepted } from "@/lib/vaultRules";
import { useColors, type Colors } from "@/theme";
import { Button, TextLink } from "./Button";
import { Field, FieldLabel } from "./Field";
import SegmentedControl from "./SegmentedControl";
import { FormStatusLine, type FormStatus } from "./FormStatus";
import { LorePicker } from "./LorePicker";
import { Text } from "./Text";
import { VAULT_KIND_LABELS } from "./VaultGallery";

const KINDS = Object.keys(VAULT_KIND_LABELS) as VaultKind[];
const MIN_TITLE = 3;
const RIGHTS_LABEL = "To moja praca albo mam zgodę autora na publikację.";

function androidThumbColor(colors: Colors) {
  return Platform.OS === "android" ? colors.page : undefined;
}

export function VaultAddPrompt() {
  const nav = useNav();
  const colors = useColors();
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
      <Button label="Dodaj mema albo fan-art" onPress={() => nav.push(paths.vaultAdd())} testID="vault-add" />
    </View>
  );
}

function ImageSlot({ image, onPress }: { image: PickedImage | null; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={image ? "Zmień obrazek" : "Wybierz obrazek"}
      testID="vault-pick-image"
      style={[styles.drop, { borderColor: colors.ink }]}
    >
      {image ? (
        <Image source={{ uri: image.uri }} style={styles.preview} contentFit="contain" accessibilityLabel="Podgląd wybranego obrazka" />
      ) : (
        <Text style={styles.center}>Dotknij, żeby wybrać obrazek z galerii. PNG, JPG, WebP albo GIF, do 5 MB.</Text>
      )}
    </Pressable>
  );
}

export function VaultForm() {
  const nav = useNav();
  const colors = useColors();
  const submit = useVaultSubmit();
  const [image, setImage] = useState<PickedImage | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<VaultKind>("meme");
  const [lore, setLore] = useState<LoreEntry | null>(null);
  const [rights, setRights] = useState(false);
  const [status, setStatus] = useState<FormStatus>({ kind: "idle" });

  const showRules = () => nav.push(paths.vaultRules());

  const choose = async () => {
    if (!rulesAccepted()) {
      showRules();
      return;
    }
    const result = await pickImage();
    if (result.kind === "picked") {
      setImage(result.image);
      setStatus({ kind: "idle" });
    } else if (result.kind === "problem") {
      setStatus({ kind: "error", message: result.message });
    }
  };

  const send = async () => {
    if (!image) {
      return;
    }
    setStatus({ kind: "sending" });
    try {
      await submit({ image, title: title.trim(), kind, author: author.trim() || undefined, loreSlug: lore?.slug });
      setStatus({ kind: "sent" });
      setImage(null);
      setTitle("");
    } catch (error) {
      setStatus({ kind: "error", message: convexErrorMessage(error) });
    }
  };

  const ready = image !== null && title.trim().length >= MIN_TITLE && rights && status.kind !== "sending";
  return (
    <View style={styles.fields}>
      <TextLink label="Zasady skarbca" onPress={showRules} variant="meta" tone="ink2" />
      <ImageSlot image={image} onPress={choose} />
      <Field label="Tytuł" value={title} onChange={setTitle} placeholder="Na przykład: Pani Kasia w 2026" maxLength={80} testID="vault-title" />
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
      <LorePicker selected={lore} onSelect={setLore} />
      <View style={styles.check}>
        <Switch
          value={rights}
          onValueChange={setRights}
          trackColor={{ true: colors.ink, false: colors.line }}
          ios_backgroundColor={colors.line}
          thumbColor={androidThumbColor(colors)}
          accessibilityLabel={RIGHTS_LABEL}
        />
        <Text style={styles.checkText}>{RIGHTS_LABEL}</Text>
      </View>
      <Button label={status.kind === "sending" ? "Wysyłam…" : "Wyślij do moderacji"} onPress={send} disabled={!ready} testID="vault-submit" />
      <FormStatusLine status={status} sentMessage="Dzięki. Pojawi się, kiedy ktoś je zatwierdzi." />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { borderTopWidth: 2, paddingTop: 24, gap: 20, marginTop: 64 },
  head: { gap: 8 },
  fields: { gap: 20 },
  drop: { borderWidth: 2, minHeight: 160, padding: 16, alignItems: "center", justifyContent: "center" },
  preview: { width: "100%", height: 240 },
  center: { textAlign: "center" },
  field: { gap: 8 },
  check: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  checkText: { flex: 1 },
});
