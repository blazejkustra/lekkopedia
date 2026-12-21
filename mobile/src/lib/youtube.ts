import { Linking } from "react-native";
import { youtubeUrl } from "./format";

export function openYouTube(videoId: string, seconds = 0) {
  return Linking.openURL(youtubeUrl(videoId, seconds));
}
