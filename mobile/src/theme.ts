import { useColorScheme } from "react-native";

const light = {
  page: "#ffffff",
  ink: "#000000",
  ink2: "#5e5e5e",
  line: "#e6e6e6",
  surface: "#f4f4f4",
  caption: "#000000",
  captionInk: "#ffffff",
  captionInk2: "#ababab",
  yellow: "#f2dc1b",
  good: "#1f6b3a",
  bad: "#a3261b",
};

const dark: typeof light = {
  ...light,
  page: "#1f1f1f",
  ink: "#f2f2f2",
  ink2: "#ababab",
  line: "#383838",
  surface: "#2a2a2a",
  good: "#6fd08c",
  bad: "#ff8a7a",
};

export type Colors = typeof light;

export const palettes = { light, dark };

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

export const fonts = {
  regular: "AtkinsonHyperlegibleNext_400Regular",
  bold: "AtkinsonHyperlegibleNext_700Bold",
  italic: "AtkinsonHyperlegibleNext_400Regular_Italic",
};

export const type = {
  display: { fontSize: 32, lineHeight: 35 },
  h1: { fontSize: 28, lineHeight: 32 },
  h2: { fontSize: 22, lineHeight: 28 },
  h3: { fontSize: 17, lineHeight: 23 },
  body: { fontSize: 16, lineHeight: 26 },
  meta: { fontSize: 14, lineHeight: 20 },
  field: { fontSize: 20, lineHeight: 26 },
};

export type TypeRole = keyof typeof type;

export const gutter = 16;

export const touchTarget = 44;
