import { Text as NativeText, type TextProps } from "react-native";
import { fonts, useColors, type Colors } from "@/theme";

type Weight = "regular" | "medium" | "semibold" | "bold";
type Tone = "text" | "soft" | "dim" | "accent" | "good" | "bad";

const TONES: Record<Tone, keyof Colors> = {
  text: "text",
  soft: "textSoft",
  dim: "dim",
  accent: "accent",
  good: "good",
  bad: "bad",
};

export type AppTextProps = TextProps & { weight?: Weight; tone?: Tone; size?: number; mono?: boolean };

export function Text({ weight = "regular", tone = "text", size = 16, mono = false, style, ...rest }: AppTextProps) {
  const colors = useColors();
  const family = mono ? (weight === "regular" ? fonts.mono : fonts.monoBold) : fonts[weight];
  return (
    <NativeText
      {...rest}
      style={[{ fontFamily: family, fontSize: size, lineHeight: Math.round(size * 1.4), color: colors[TONES[tone]] }, style]}
    />
  );
}
