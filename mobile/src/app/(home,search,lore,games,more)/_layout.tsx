import { Stack } from "expo-router";
import { useColors } from "@/theme";

const ROOT_SCREENS: Record<string, { name: string; title: string }> = {
  "(home)": { name: "index", title: "Lekkopedia" },
  "(search)": { name: "szukaj", title: "Szukaj" },
  "(lore)": { name: "lekkopedia", title: "Lekkopedia" },
  "(games)": { name: "zagraj", title: "Zagraj" },
  "(more)": { name: "wiecej", title: "Więcej" },
};

export const unstable_settings = {
  "(home)": { initialRouteName: "index" },
  "(search)": { initialRouteName: "szukaj" },
  "(lore)": { initialRouteName: "lekkopedia" },
  "(games)": { initialRouteName: "zagraj" },
  "(more)": { initialRouteName: "wiecej" },
};

export default function TabStack({ segment }: { segment: string }) {
  const colors = useColors();
  const root = ROOT_SCREENS[segment] ?? ROOT_SCREENS["(home)"];
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text },
        headerLargeTitleStyle: { color: colors.text },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name={root.name} options={{ title: root.title, headerLargeTitle: true }} />
    </Stack>
  );
}
