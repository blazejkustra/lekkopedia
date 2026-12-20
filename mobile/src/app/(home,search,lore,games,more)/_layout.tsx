import { Stack } from "expo-router";
import { CaptionBox } from "@/components/Caption";
import { fonts, useColors } from "@/theme";

type RootScreen = { name: string; title: string; wordmark?: boolean };

const ROOT_SCREENS: Record<string, RootScreen> = {
  "(home)": { name: "index", title: "Lekkopedia", wordmark: true },
  "(search)": { name: "szukaj", title: "Szukaj" },
  "(lore)": { name: "lekkopedia", title: "Lekkopedia" },
  "(games)": { name: "zagraj", title: "Zagraj" },
  "(more)": { name: "wiecej", title: "Więcej" },
};

export const unstable_settings = {
  home: { anchor: "index" },
  search: { anchor: "szukaj" },
  lore: { anchor: "lekkopedia" },
  games: { anchor: "zagraj" },
  more: { anchor: "wiecej" },
};

function Wordmark() {
  return (
    <CaptionBox variant="h2">lekkopedia</CaptionBox>
  );
}

export default function TabStack({ segment }: { segment: string }) {
  const colors = useColors();
  const root = ROOT_SCREENS[segment] ?? ROOT_SCREENS["(home)"];
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.ink,
        headerTitleStyle: { color: colors.ink, fontFamily: fonts.bold },
        headerLargeTitleStyle: { color: colors.ink, fontFamily: fonts.bold },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.page },
      }}
    >
      <Stack.Screen
        name={root.name}
        options={root.wordmark ? { title: root.title, headerTitle: Wordmark } : { title: root.title, headerLargeTitle: true }}
      />
    </Stack>
  );
}
