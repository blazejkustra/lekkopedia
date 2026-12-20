import { useState, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type TextLayoutEvent, type ViewStyle } from "react-native";
import { useColors, type TypeRole } from "@/theme";
import { Text } from "./Text";

const EDGE = " ";

const LINE_PADDING = 6;

type CaptionTone = "white" | "yellow";

function keepTogether(children: ReactNode) {
  return typeof children === "string" ? children.replace(/ /g, "\u00a0") : children;
}

type CaptionProps = { children: ReactNode; tone?: CaptionTone; edges?: boolean };

export function Caption({ children, tone = "white", edges = true }: CaptionProps) {
  const colors = useColors();
  return (
    <Text style={{ backgroundColor: colors.caption, color: tone === "yellow" ? colors.yellow : colors.captionInk }}>
      {edges && EDGE}
      {keepTogether(children)}
      {edges && EDGE}
    </Text>
  );
}

type SpokenProps = { text: string; variant?: TypeRole; weight?: "regular" | "bold" };

function lineTexts(event: TextLayoutEvent) {
  return event.nativeEvent.lines.map((line) => line.text.trim()).filter(Boolean);
}

export function Spoken({ text, variant = "h3", weight = "bold" }: SpokenProps) {
  const colors = useColors();
  const [lines, setLines] = useState<string[] | null>(null);
  return (
    <View accessible accessibilityLabel={text}>
      <Text
        variant={variant}
        weight={weight}
        onTextLayout={(event) => setLines(lineTexts(event))}
        style={[styles.measure, lines && styles.measured]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {text}
      </Text>
      {lines?.map((line, index) => (
        <View key={index} style={[styles.line, { backgroundColor: colors.caption }]}>
          <Text variant={variant} weight={weight} style={{ color: colors.captionInk }}>
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
}

type CaptionBoxProps = {
  children: ReactNode;
  tone?: CaptionTone;
  variant?: TypeRole;
  weight?: "regular" | "bold";
  style?: StyleProp<ViewStyle>;
};

export function CaptionBox({ children, tone = "white", variant = "meta", weight = "bold", style }: CaptionBoxProps) {
  const colors = useColors();
  return (
    <View style={[styles.box, { backgroundColor: colors.caption }, style]}>
      <Text variant={variant} weight={weight} style={{ color: tone === "yellow" ? colors.yellow : colors.captionInk }}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4 },
  measure: { marginHorizontal: LINE_PADDING + 1, opacity: 0 },
  measured: { position: "absolute", left: 0, right: 0 },
  line: { alignSelf: "flex-start", paddingHorizontal: LINE_PADDING, marginBottom: 2 },
});
