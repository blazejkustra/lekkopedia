import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { VaultItem, VaultKind } from "@/data/types";
import { formatDate } from "@/lib/format";
import { useNav } from "@/lib/nav";
import { touchTarget, useColors } from "@/theme";
import { Text } from "./Text";
import { useVaultActions } from "./useVaultActions";

export const VAULT_KIND_LABELS: Record<VaultKind, string> = { meme: "Mem", fanart: "Fan-art" };

type ShownItem = VaultItem & { url: string };

const DEFAULT_RATIO = 1;

function hasImage(item: VaultItem): item is ShownItem {
  return item.url !== null;
}

function metaLine(item: VaultItem) {
  const date = formatDate(new Date(item.createdAt).toISOString().slice(0, 10));
  const author = item.author ? `autor: ${item.author}` : null;
  return [VAULT_KIND_LABELS[item.kind], author, date].filter(Boolean).join(", ");
}

function splitColumns(items: ShownItem[]) {
  return [items.filter((_, index) => index % 2 === 0), items.filter((_, index) => index % 2 === 1)];
}

function Tile({ item, onOpen, onMenu }: { item: ShownItem; onOpen: () => void; onMenu: () => void }) {
  const nav = useNav();
  const colors = useColors();
  const [ratio, setRatio] = useState(DEFAULT_RATIO);
  return (
    <View style={styles.tile} testID="vault-item">
      <Pressable onPress={onOpen} onLongPress={onMenu} accessibilityRole="imagebutton" accessibilityLabel={item.title}>
        <Image
          source={{ uri: item.url }}
          style={[styles.image, { aspectRatio: ratio, backgroundColor: colors.surface }]}
          contentFit="cover"
          transition={150}
          onLoad={(event) => setRatio(event.source.width / event.source.height)}
        />
      </Pressable>
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text weight="bold">{item.title}</Text>
          <Text variant="meta" tone="ink2">
            {metaLine(item)}
          </Text>
        </View>
        <Pressable onPress={onMenu} accessibilityRole="button" accessibilityLabel="Zgłoś albo zablokuj" testID="vault-item-menu" style={styles.menu}>
          <SymbolView name={{ ios: "ellipsis", android: "more_vert" }} tintColor={colors.ink2} size={18} />
        </Pressable>
      </View>
      {item.loreSlug && (
        <Pressable onPress={() => nav.loreEntry(item.loreSlug ?? "")} accessibilityRole="link" style={styles.loreLink}>
          <Text variant="meta" tone="ink2" underline>
            hasło w Lekkopedii
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function ViewerAction({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID} style={styles.viewerAction}>
      <Text weight="bold" underline style={styles.viewerActionText}>
        {label}
      </Text>
    </Pressable>
  );
}

function Viewer({ item, onClose }: { item: ShownItem | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { reportItem, blockItemAuthor } = useVaultActions();
  return (
    <Modal visible={item !== null} animationType="fade" onRequestClose={onClose} transparent>
      <Pressable style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]} onPress={onClose}>
        {item && (
          <>
            <Image source={{ uri: item.url }} style={styles.viewerImage} contentFit="contain" />
            <Text weight="bold" style={styles.viewerText}>
              {item.title}
            </Text>
            <View style={styles.viewerActions}>
              <ViewerAction label="Zgłoś" onPress={() => reportItem(item, onClose)} testID="vault-viewer-report" />
              {item.authorHash && <ViewerAction label="Zablokuj autora" onPress={() => blockItemAuthor(item, onClose)} testID="vault-viewer-block" />}
            </View>
          </>
        )}
      </Pressable>
    </Modal>
  );
}

export function VaultGallery({ items }: { items: VaultItem[] }) {
  const [opened, setOpened] = useState<ShownItem | null>(null);
  const { openMenu } = useVaultActions();
  const columns = splitColumns(items.filter(hasImage));
  return (
    <View style={styles.columns}>
      {columns.map((column, index) => (
        <View key={index} style={styles.column}>
          {column.map((item) => (
            <Tile key={item._id} item={item} onOpen={() => setOpened(item)} onMenu={() => openMenu(item)} />
          ))}
        </View>
      ))}
      <Viewer item={opened} onClose={() => setOpened(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", gap: 16 },
  column: { flex: 1, gap: 24 },
  tile: { gap: 4 },
  image: { width: "100%", marginBottom: 4 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  titleText: { flex: 1, gap: 4 },
  menu: { width: touchTarget, height: touchTarget, marginTop: -10, marginRight: -12, alignItems: "center", justifyContent: "center" },
  loreLink: { minHeight: touchTarget, justifyContent: "center", alignSelf: "flex-start" },
  viewer: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center", gap: 12 },
  viewerImage: { width: "100%", flex: 1 },
  viewerText: { color: "#fff", paddingHorizontal: 16 },
  viewerActions: { flexDirection: "row", gap: 24, paddingHorizontal: 16, paddingBottom: 16 },
  viewerAction: { minHeight: touchTarget, justifyContent: "center" },
  viewerActionText: { color: "#fff" },
});
