import { Image } from "expo-image";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { VaultItem, VaultKind } from "@/data/types";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { Text } from "./Text";

export const VAULT_KIND_LABELS: Record<VaultKind, string> = { meme: "Mem", fanart: "Fan-art" };

type ShownItem = VaultItem & { url: string };

const DEFAULT_RATIO = 1;

function hasImage(item: VaultItem): item is ShownItem {
  return item.url !== null;
}

function metaLine(item: VaultItem) {
  const date = formatDate(new Date(item.createdAt).toISOString().slice(0, 10));
  return [VAULT_KIND_LABELS[item.kind], item.author, date].filter(Boolean).join(" · ");
}

function splitColumns(items: ShownItem[]) {
  return [items.filter((_, index) => index % 2 === 0), items.filter((_, index) => index % 2 === 1)];
}

function Tile({ item, onOpen }: { item: ShownItem; onOpen: () => void }) {
  const nav = useNav();
  const [ratio, setRatio] = useState(DEFAULT_RATIO);
  return (
    <View style={styles.tile}>
      <Pressable onPress={onOpen} accessibilityRole="imagebutton" accessibilityLabel={item.title}>
        <Image
          source={{ uri: item.url }}
          style={[styles.image, { aspectRatio: ratio }]}
          contentFit="cover"
          transition={150}
          onLoad={(event) => setRatio(event.source.width / event.source.height)}
        />
      </Pressable>
      <Text weight="semibold" size={14}>
        {item.title}
      </Text>
      <Text size={13} tone="dim">
        {metaLine(item)}
      </Text>
      {item.loreSlug && (
        <Text size={13} tone="accent" onPress={() => nav.loreEntry(item.loreSlug ?? "")}>
          hasło w Lekkopedii
        </Text>
      )}
    </View>
  );
}

function Viewer({ item, onClose }: { item: ShownItem | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={item !== null} animationType="fade" onRequestClose={onClose} transparent>
      <Pressable style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]} onPress={onClose}>
        {item && (
          <>
            <Image source={{ uri: item.url }} style={styles.viewerImage} contentFit="contain" />
            <Text weight="semibold" style={styles.viewerText}>
              {item.title}
            </Text>
          </>
        )}
      </Pressable>
    </Modal>
  );
}

export function VaultGallery({ items }: { items: VaultItem[] }) {
  const [opened, setOpened] = useState<ShownItem | null>(null);
  const columns = splitColumns(items.filter(hasImage));
  return (
    <View style={styles.columns}>
      {columns.map((column, index) => (
        <View key={index} style={styles.column}>
          {column.map((item) => (
            <Tile key={item._id} item={item} onOpen={() => setOpened(item)} />
          ))}
        </View>
      ))}
      <Viewer item={opened} onClose={() => setOpened(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", gap: 12 },
  column: { flex: 1, gap: 16 },
  tile: { gap: 2 },
  image: { width: "100%", borderRadius: 10, borderCurve: "continuous", marginBottom: 6 },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center", alignItems: "center", gap: 12 },
  viewerImage: { width: "100%", flex: 1 },
  viewerText: { color: "#fff", paddingHorizontal: 16, paddingBottom: 16 },
});
