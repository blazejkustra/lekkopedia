import { useColorScheme } from "react-native";

const light = {
  bg: "#fbfaf6",
  panel: "#f1efe8",
  line: "#e0ddd4",
  text: "#16171a",
  textSoft: "#3d3f44",
  dim: "#615e57",
  accent: "#7d6200",
  accentInk: "#ffffff",
  markBg: "#ffe680",
  markInk: "#16171a",
  strip: "#928d82",
  good: "#1f6b3a",
  bad: "#a3261b",
  brand: "#f2dc1b",
};

const dark: typeof light = {
  bg: "#0e0f11",
  panel: "#16181b",
  line: "#2a2d31",
  text: "#e9e7e2",
  textSoft: "#c9c6bf",
  dim: "#8d8a84",
  accent: "#f2dc1b",
  accentInk: "#141414",
  markBg: "#f2dc1b",
  markInk: "#141414",
  strip: "#5f646b",
  good: "#6fd08c",
  bad: "#ff8a7a",
  brand: "#f2dc1b",
};

export type Colors = typeof light;

export const palettes = { light, dark };

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

export const fonts = {
  regular: "InterTight_400Regular",
  medium: "InterTight_500Medium",
  semibold: "InterTight_600SemiBold",
  bold: "InterTight_700Bold",
  mono: "JetBrainsMono_400Regular",
  monoBold: "JetBrainsMono_600SemiBold",
};

export const gutter = 16;
