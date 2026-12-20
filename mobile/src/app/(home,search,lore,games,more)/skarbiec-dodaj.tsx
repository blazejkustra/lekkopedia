import { Stack } from "expo-router";
import { Lead, Screen } from "@/components/Screen";
import { VaultForm } from "@/components/VaultForm";

export default function VaultAdd() {
  return (
    <Screen testID="vault-add-screen">
      <Stack.Screen options={{ title: "Dodaj do skarbca" }} />
      <Lead>Każde zgłoszenie oglądamy przed publikacją. Widać tylko zatwierdzone.</Lead>
      <VaultForm />
    </Screen>
  );
}
