import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { HigherLowerGame } from "@/components/games/HigherLowerGame";
import { Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { useGamePool } from "@/data/content";

export default function HigherLowerScreen() {
  const pool = useGamePool();
  return (
    <Screen>
      <Stack.Screen options={{ title: "Wyżej czy niżej" }} />
      <View style={styles.intro}>
        <Text size={16} tone="soft">
          Który odcinek obejrzało więcej osób? Zgaduj, aż się pomylisz. Wyświetlenia są zaokrąglone, tak jak pokazuje je YouTube.
        </Text>
      </View>
      {pool ? <HigherLowerGame pool={pool} /> : <Loading />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingTop: 4, paddingBottom: 16 },
});
