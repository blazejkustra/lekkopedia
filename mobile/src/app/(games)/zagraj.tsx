import { GameTeasers } from "@/components/GameTeasers";
import { Screen } from "@/components/Screen";

export default function Games() {
  return (
    <Screen testID="games-screen">
      <GameTeasers />
    </Screen>
  );
}
