import { GameTeasers, useTeaserSeed } from "@/components/GameTeasers";
import { Screen } from "@/components/Screen";

export default function Games() {
  const { seed, reseed } = useTeaserSeed();
  return (
    <Screen onRefresh={reseed}>
      <GameTeasers seed={seed} />
    </Screen>
  );
}
