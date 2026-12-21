import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import { Alert, Linking } from "react-native";
import { SITE_URL } from "./site";

export const CONTACT_EMAIL = "kustrablazej@gmail.com";
export const PRIVACY_URL = `${SITE_URL}/privacy.html`;
export const SUPPORT_URL = `${SITE_URL}/support.html`;

function showEmailAddress() {
  Alert.alert("Napisz do nas", CONTACT_EMAIL, [
    { text: "Zamknij", style: "cancel" },
    { text: "Kopiuj adres", onPress: () => Clipboard.setStringAsync(CONTACT_EMAIL) },
  ]);
}

export async function writeEmail() {
  try {
    await Linking.openURL(`mailto:${CONTACT_EMAIL}`);
  } catch {
    showEmailAddress();
  }
}

export function openPage(url: string) {
  return WebBrowser.openBrowserAsync(url);
}
