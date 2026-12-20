import { createContext, useContext } from "react";
import { Text as NativeText, type TextProps, type TextStyle } from "react-native";
import { fonts, type, useColors, type Colors, type TypeRole } from "@/theme";

type Weight = "regular" | "bold";
type Tone = "ink" | "ink2" | "good" | "bad";

const TONES: Record<Tone, keyof Colors> = { ink: "ink", ink2: "ink2", good: "good", bad: "bad" };

const HEADING_ROLES: TypeRole[] = ["display", "h1", "h2", "h3"];

const InsideText = createContext(false);

export type AppTextProps = TextProps & {
  variant?: TypeRole;
  weight?: Weight;
  tone?: Tone;
  italic?: boolean;
  tabular?: boolean;
  underline?: boolean;
};

function fontFamily(variant: TypeRole | undefined, weight: Weight | undefined, italic: boolean, nested: boolean) {
  if (italic) {
    return fonts.italic;
  }
  if (weight) {
    return weight === "bold" ? fonts.bold : fonts.regular;
  }
  if (nested && !variant) {
    return undefined;
  }
  return variant && HEADING_ROLES.includes(variant) ? fonts.bold : fonts.regular;
}

export function Text({ variant, weight, tone, italic = false, tabular = false, underline = false, style, children, ...rest }: AppTextProps) {
  const colors = useColors();
  const nested = useContext(InsideText);
  const family = fontFamily(variant, weight, italic, nested);
  const own: TextStyle = {
    ...(variant || !nested ? type[variant ?? "body"] : null),
    ...(family ? { fontFamily: family } : null),
    ...(tone || !nested ? { color: colors[TONES[tone ?? "ink"]] } : null),
  };
  return (
    <NativeText
      {...rest}
      style={[
        own,
        tabular && { fontVariant: ["tabular-nums"] },
        underline && { textDecorationLine: "underline" },
        style,
      ]}
    >
      <InsideText.Provider value>{children}</InsideText.Provider>
    </NativeText>
  );
}

export function useInsideText() {
  return useContext(InsideText);
}
