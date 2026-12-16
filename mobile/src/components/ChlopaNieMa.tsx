import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CHLOPA_ORIGIN } from "@/lib/lore";
import { useNav } from "@/lib/nav";
import { useColors } from "@/theme";
import { Sticker } from "./Sticker";
import { Text } from "./Text";

type ChlopaNieMaProps = { title?: string; children?: ReactNode };

/** The site's empty state, named after the running joke. */
export function ChlopaNieMa({ title = "Chłopa nie ma.", children }: ChlopaNieMaProps) {
  const colors = useColors();
  const nav = useNav();
  return (
    <View style={[styles.box, { borderColor: colors.line }]}>
      <Sticker name="przewraca-oczami" height={96} tilt={7} style={styles.sticker} />
      <Text weight="bold" size={24} style={styles.title}>
        {title}
      </Text>
      {children}
      <Pressable onPress={() => nav.episode(CHLOPA_ORIGIN.videoId, CHLOPA_ORIGIN.seconds)} style={styles.origin}>
        <Text size={13} tone="dim">
          <Text size={13} tone="accent" weight="semibold">
            Skąd to się wzięło
          </Text>{" "}
          · {CHLOPA_ORIGIN.title}, 6:50
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderStyle: "dashed", borderRadius: 12, padding: 20, marginVertical: 16, gap: 8 },
  sticker: { alignSelf: "flex-end", marginBottom: -24 },
  title: { letterSpacing: -0.4 },
  origin: { marginTop: 4 },
});
