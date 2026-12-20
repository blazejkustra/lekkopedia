import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CHLOPA_ORIGIN } from "@/lib/lore";
import { useNav } from "@/lib/nav";
import { Sticker } from "./Sticker";
import { Text } from "./Text";

type ChlopaNieMaProps = { title?: string; children?: ReactNode };

export function ChlopaNieMa({ title = "Chłopa nie ma.", children }: ChlopaNieMaProps) {
  const nav = useNav();
  return (
    <View style={styles.box}>
      <Sticker name="przewraca-oczami" height={96} tilt={7} style={styles.sticker} />
      <View style={styles.body}>
        <Text variant="h2">{title}</Text>
        {children}
        <Pressable onPress={() => nav.episode(CHLOPA_ORIGIN.videoId, CHLOPA_ORIGIN.seconds)} accessibilityRole="link" style={styles.origin}>
          <Text variant="meta" tone="ink2">
            <Text underline>Skąd to się wzięło</Text>: „{CHLOPA_ORIGIN.title}”, 6:50
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginVertical: 32, paddingRight: 104 },
  sticker: { position: "absolute", top: 0, right: 0 },
  body: { gap: 8 },
  origin: { marginTop: 4, minHeight: 44, justifyContent: "center" },
});
