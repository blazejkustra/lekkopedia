import { Stack } from "expo-router";
import { HigherLowerGame } from "@/components/games/HigherLowerGame";
import { Lead, Loading, Screen } from "@/components/Screen";
import { useGamePool } from "@/data/content";

export default function HigherLowerScreen() {
  const pool = useGamePool();
  return (
    <Screen testID="higher-lower-screen">
      <Stack.Screen options={{ title: "Wyżej czy niżej" }} />
      <Lead>Który odcinek obejrzało więcej osób? Zgaduj, aż się pomylisz. Wyświetlenia są zaokrąglone, tak jak pokazuje je YouTube.</Lead>
      {pool ? <HigherLowerGame pool={pool} /> : <Loading />}
    </Screen>
  );
}
