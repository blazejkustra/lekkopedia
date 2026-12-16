import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";
import { youtubeUrl } from "./format";

export async function openYouTube(videoId: string, seconds = 0) {
  const url = youtubeUrl(videoId, seconds);
  const appUrl = `youtube://${videoId}?t=${Math.floor(seconds)}`;
  if (await Linking.canOpenURL(appUrl).catch(() => false)) {
    await Linking.openURL(appUrl);
    return;
  }
  await WebBrowser.openBrowserAsync(url, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
}
