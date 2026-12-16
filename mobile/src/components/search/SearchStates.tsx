import { StyleSheet, View } from "react-native";
import { Chip, Chips } from "@/components/Chip";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Label } from "@/components/Section";
import { Text } from "@/components/Text";

export function TryChips({ chips, onPick }: { chips: string[]; onPick: (chip: string) => void }) {
  return (
    <View style={styles.tryChips}>
      <Label>Spróbuj</Label>
      <Chips>
        {chips.map((chip) => (
          <Chip key={chip} label={chip} onPress={() => onPick(chip)} />
        ))}
      </Chips>
    </View>
  );
}

export function Searching() {
  return (
    <Text tone="dim" style={styles.searching}>
      szukam…
    </Text>
  );
}

export function NoTextResults({ term }: { term: string }) {
  return (
    <ChlopaNieMa>
      <Text tone="soft">Nic nie pasuje do „{term}”. Spróbuj słowa, które mogło paść w rozmowie, albo krótszej frazy.</Text>
      <Text tone="soft">
        Nie ma tego, a pamiętasz, że padło?{" "}
        <Text tone="dim" weight="semibold" accessibilityState={{ disabled: true }}>
          Daj znać
        </Text>
      </Text>
      <Text size={13} tone="dim">
        Zgłoszenia działają na razie tylko na stronie.
      </Text>
    </ChlopaNieMa>
  );
}

const styles = StyleSheet.create({
  tryChips: { marginTop: 8 },
  searching: { marginTop: 16 },
});
