import * as ImagePicker from "expo-image-picker";
import type { PickedImage } from "@/data/types";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES_BY_EXTENSION: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const ALLOWED_TYPES = new Set(Object.values(TYPES_BY_EXTENSION));

export type PickResult = { kind: "picked"; image: PickedImage } | { kind: "problem"; message: string } | { kind: "cancelled" };

function mimeTypeOf(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) {
    return asset.mimeType;
  }
  const extension = (asset.fileName ?? asset.uri).split(".").pop()?.toLowerCase() ?? "";
  return TYPES_BY_EXTENSION[extension] ?? "";
}

export async function pickImage(): Promise<PickResult> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) {
    return { kind: "cancelled" };
  }
  const mimeType = mimeTypeOf(asset);
  if (!ALLOWED_TYPES.has(mimeType)) {
    return { kind: "problem", message: "Dozwolone są tylko obrazy PNG, JPEG, WebP i GIF." };
  }
  if (asset.fileSize !== undefined && asset.fileSize > MAX_BYTES) {
    return { kind: "problem", message: "Plik jest większy niż 5 MB." };
  }
  return { kind: "picked", image: { uri: asset.uri, mimeType } };
}
