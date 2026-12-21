import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet } from "react-native";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Lead, Loading, Screen } from "@/components/Screen";
import SegmentedControl from "@/components/SegmentedControl";
import { Text } from "@/components/Text";
import { VaultAddPrompt } from "@/components/VaultForm";
import { VaultGallery } from "@/components/VaultGallery";
import { useVaultApproved } from "@/data/content";
import type { VaultKind } from "@/data/types";
import { isHidden, useHiddenVault } from "@/lib/vaultHidden";

const FILTERS: Array<{ value: VaultKind | null; label: string }> = [
  { value: null, label: "Wszystko" },
  { value: "meme", label: "Memy" },
  { value: "fanart", label: "Fan-arty" },
];

function Items({ kind }: { kind: VaultKind | null }) {
  const { items: approved } = useVaultApproved(kind);
  const hidden = useHiddenVault();
  if (approved === undefined) {
    return <Loading />;
  }
  const items = approved.filter((item) => !isHidden(item, hidden));
  if (items.length === 0) {
    return (
      <ChlopaNieMa title="Na razie pusto. Chłopa nie ma.">
        <Text>Skarbiec czeka na pierwszy mem. Może twój?</Text>
      </ChlopaNieMa>
    );
  }
  return <VaultGallery items={items} />;
}

export default function Vault() {
  const [kind, setKind] = useState<VaultKind | null>(null);
  return (
    <Screen testID="vault-screen">
      <Stack.Screen options={{ title: "Skarbiec", headerLargeTitle: true }} />
      <Lead>Memy i fan-arty od widzów. Pani Kasia w każdej możliwej formie mile widziana.</Lead>
      <SegmentedControl
        values={FILTERS.map((filter) => filter.label)}
        selectedIndex={FILTERS.findIndex((filter) => filter.value === kind)}
        onChange={(event) => setKind(FILTERS[event.nativeEvent.selectedSegmentIndex].value)}
        accessibilityLabel="Rodzaj"
        style={styles.filters}
      />
      <Items kind={kind} />
      <VaultAddPrompt />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { marginBottom: 24 },
});
