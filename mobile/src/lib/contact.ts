import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";
import { SITE_URL } from "./site";

export const CONTACT_EMAIL = "kustrablazej@gmail.com";
export const PRIVACY_URL = `${SITE_URL}/privacy.html`;
export const SUPPORT_URL = `${SITE_URL}/support.html`;

export function writeEmail() {
  return Linking.openURL(`mailto:${CONTACT_EMAIL}`);
}

export function openPage(url: string) {
  return WebBrowser.openBrowserAsync(url);
}
