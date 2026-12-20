import { Image } from "expo-image";
import type { StyleProp, ImageStyle } from "react-native";

const STICKERS = {
  blagam: { width: 228, source: require("@/assets/stickers/blagam.webp") },
  mysli: { width: 190, source: require("@/assets/stickers/mysli.webp") },
  podejrzliwy: { width: 213, source: require("@/assets/stickers/podejrzliwy.webp") },
  "przewraca-oczami": { width: 213, source: require("@/assets/stickers/przewraca-oczami.webp") },
  "rece-skrzyzowane": { width: 215, source: require("@/assets/stickers/rece-skrzyzowane.webp") },
  "reka-na-czole": { width: 261, source: require("@/assets/stickers/reka-na-czole.webp") },
  "smiech-garnitur": { width: 225, source: require("@/assets/stickers/smiech-garnitur.webp") },
  "smiech-mikrofon": { width: 291, source: require("@/assets/stickers/smiech-mikrofon.webp") },
  "smiech-palec": { width: 221, source: require("@/assets/stickers/smiech-palec.webp") },
  szok: { width: 224, source: require("@/assets/stickers/szok.webp") },
  tlumaczy: { width: 258, source: require("@/assets/stickers/tlumaczy.webp") },
  zachwyt: { width: 202, source: require("@/assets/stickers/zachwyt.webp") },
  zalamany: { width: 193, source: require("@/assets/stickers/zalamany.webp") },
  zmeczony: { width: 338, source: require("@/assets/stickers/zmeczony.webp") },
} as const;

const SOURCE_HEIGHT = 300;

export type StickerName = keyof typeof STICKERS;

export const STICKER_NAMES = Object.keys(STICKERS) as StickerName[];

type StickerProps = { name: StickerName; height: number; tilt?: number; style?: StyleProp<ImageStyle> };

export function Sticker({ name, height, tilt = 0, style }: StickerProps) {
  const sticker = STICKERS[name];
  const width = Math.round((sticker.width / SOURCE_HEIGHT) * height);
  return (
    <Image
      source={sticker.source}
      style={[{ width, height, transform: [{ rotate: `${tilt}deg` }] }, style]}
      contentFit="contain"
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
