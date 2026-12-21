import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import type { PickedImage } from "@/data/types";

const MAX_BYTES = 5 * 1024 * 1024;
const JPEG_QUALITY = 0.9;
const TYPES_BY_EXTENSION: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const ALLOWED_TYPES = new Set(Object.values(TYPES_BY_EXTENSION));
const TOO_BIG = "Plik jest większy niż 5 MB.";

export type PickResult = { kind: "picked"; image: PickedImage } | { kind: "problem"; message: string } | { kind: "cancelled" };

function mimeTypeOf(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) {
    return asset.mimeType;
  }
  const extension = (asset.fileName ?? asset.uri).split(".").pop()?.toLowerCase() ?? "";
  return TYPES_BY_EXTENSION[extension] ?? "";
}

async function withoutMetadata(image: PickedImage): Promise<PickedImage> {
  if (image.mimeType === "image/gif") {
    return image;
  }
  const png = image.mimeType === "image/png";
  const rendered = await ImageManipulator.manipulate(image.uri).renderAsync();
  const saved = await rendered.saveAsync({ format: png ? SaveFormat.PNG : SaveFormat.JPEG, compress: JPEG_QUALITY });
  return { uri: saved.uri, mimeType: png ? "image/png" : "image/jpeg" };
}

async function sizeOf(uri: string) {
  const file = await fetch(uri);
  return (await file.blob()).size;
}

export async function pickImage(): Promise<PickResult> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    exif: false,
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
  const image = await withoutMetadata({ uri: asset.uri, mimeType });
  if ((await sizeOf(image.uri)) > MAX_BYTES) {
    return { kind: "problem", message: TOO_BIG };
  }
  return { kind: "picked", image };
}
