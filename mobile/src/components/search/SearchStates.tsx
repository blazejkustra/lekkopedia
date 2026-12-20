import { StyleSheet, View } from "react-native";
import { Chip, Chips } from "@/components/Chip";
import { ChlopaNieMa } from "@/components/ChlopaNieMa";
import { Text } from "@/components/Text";

export function TryChips({ chips, onPick }: { chips: string[]; onPick: (chip: string) => void }) {
  return (
    <View style={styles.tryChips}>
      <Text variant="meta" tone="ink2">
        Spróbuj
      </Text>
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
    <Text tone="ink2" style={styles.searching}>
      szukam…
    </Text>
  );
}

export function NoTextResults({ term }: { term: string }) {
  return (
    <ChlopaNieMa>
      <Text>Nic nie pasuje do „{term}”. Spróbuj słowa, które mogło paść w rozmowie, albo krótszej frazy.</Text>
      <Text>
        Nie ma tego, a pamiętasz, że padło? Zgłoszenia działają na razie tylko na stronie.
      </Text>
    </ChlopaNieMa>
  );
}

const styles = StyleSheet.create({
  tryChips: { marginTop: 24, gap: 8 },
  searching: { marginTop: 24 },
});
