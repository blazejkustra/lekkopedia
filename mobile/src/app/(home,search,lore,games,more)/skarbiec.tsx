import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Loading, Screen } from "@/components/Screen";
import { Segmented } from "@/components/Segmented";
import { Text } from "@/components/Text";
import { VaultForm } from "@/components/VaultForm";
import { VaultGallery } from "@/components/VaultGallery";
import { useVaultApproved } from "@/data/content";
import type { VaultKind } from "@/data/types";

const FILTERS: Array<{ value: VaultKind | null; label: string }> = [
  { value: null, label: "Wszystko" },
  { value: "meme", label: "Memy" },
  { value: "fanart", label: "Fan-arty" },
];

function Items({ kind }: { kind: VaultKind | null }) {
  const { items } = useVaultApproved(kind);
  if (items === undefined) {
    return <Loading />;
  }
  if (items.length === 0) {
    return (
      <ChlopaNieMa title="Na razie pusto. Chłopa nie ma.">
        <Text tone="soft">Skarbiec czeka na pierwszy mem. Może twój?</Text>
      </ChlopaNieMa>
    );
  }
  return <VaultGallery items={items} />;
}

export default function Vault() {
  const [kind, setKind] = useState<VaultKind | null>(null);
  return (
    <Screen>
      <Stack.Screen options={{ title: "Skarbiec", headerLargeTitle: true }} />
      <Text size={17} tone="soft" style={styles.lead}>
        Memy i fan-arty od widzów. Pani Kasia w każdej możliwej formie mile widziana.
      </Text>
      <View style={styles.filters}>
        <Segmented options={FILTERS} value={kind} onChange={setKind} />
      </View>
      <Items kind={kind} />
      <VaultForm />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: 16 },
  filters: { marginBottom: 12 },
});
