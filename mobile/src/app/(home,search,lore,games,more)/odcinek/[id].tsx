import { useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";

export default function EpisodePlaceholder() {
  const { id, t } = useLocalSearchParams<{ id: string; t?: string }>();
  return (
    <Screen>
      <Text tone="dim">
        Odcinek {id} {t ? `od ${t} s` : ""}
      </Text>
    </Screen>
  );
}
