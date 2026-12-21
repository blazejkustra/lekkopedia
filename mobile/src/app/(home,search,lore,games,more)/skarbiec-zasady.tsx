import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, TextLink } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { CONTACT_EMAIL, writeEmail } from "@/lib/contact";
import { acceptRules } from "@/lib/vaultRules";

const RULES = [
  "Wrzucaj memy i fan-arty związane z Lekko Stronniczym.",
  "Zero tolerancji dla treści obraźliwych, nienawistnych, erotycznych, brutalnych i dla nękania kogokolwiek. Takie obrazki odrzucamy.",
  "Wrzucaj tylko swoje prace albo takie, na które masz zgodę autora.",
  "Każdy obrazek oglądamy przed publikacją. Widać tylko zatwierdzone.",
  "Opublikowany obrazek możemy usunąć w każdej chwili, na przykład po zgłoszeniu.",
  "Autor obrazka usuniętego za złamanie zasad traci możliwość wysyłania kolejnych.",
  "Coś ci nie pasuje? Przytrzymaj obrazek albo dotknij trzech kropek i wybierz Zgłoś. Zgłoszenia sprawdzamy najszybciej, jak się da. Możesz też zablokować autora, wtedy nie zobaczysz już nic od tej osoby.",
];

export default function VaultRules() {
  const router = useRouter();
  const accept = () => {
    acceptRules();
    router.back();
  };
  return (
    <Screen testID="vault-rules-screen">
      <Stack.Screen options={{ title: "Zasady skarbca" }} />
      <View style={styles.rules}>
        {RULES.map((rule) => (
          <Text key={rule}>{rule}</Text>
        ))}
      </View>
      <View style={styles.contact}>
        <Text variant="meta" tone="ink2">
          Kontakt w sprawie treści w skarbcu:
        </Text>
        <TextLink label={CONTACT_EMAIL} onPress={writeEmail} variant="meta" />
      </View>
      <Button label="Akceptuję zasady" onPress={accept} testID="vault-rules-accept" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rules: { gap: 16 },
  contact: { gap: 4, marginTop: 24, marginBottom: 32 },
});
