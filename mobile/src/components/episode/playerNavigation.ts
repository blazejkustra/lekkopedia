import { Linking } from "react-native";
import type { ShouldStartLoadRequest, WebViewOpenWindowEvent } from "react-native-webview/lib/WebViewTypes";
import { PLAYER_BASE_URL } from "./playerHtml";

const HTTPS_URL = /^https:\/\/([^/?#:]+)(\/[^?#]*)?/;
const EMBED_HOSTS = ["www.youtube.com", "www.youtube-nocookie.com"];
const PLAYER_FRAME_DOMAINS = ["youtube.com", "youtube-nocookie.com", "google.com", "doubleclick.net", "ytimg.com", "googlevideo.com", "gstatic.com"];

function parseHttps(url: string) {
  const match = url.match(HTTPS_URL);
  return match ? { host: match[1].toLowerCase(), path: match[2] ?? "/" } : null;
}

function isPlayerPage(url: string) {
  return parseHttps(url)?.host === parseHttps(PLAYER_BASE_URL)?.host;
}

function isEmbed(url: string) {
  const parsed = parseHttps(url);
  return parsed !== null && EMBED_HOSTS.includes(parsed.host) && parsed.path.startsWith("/embed/");
}

function isPlayerFrame(url: string) {
  const host = parseHttps(url)?.host;
  return host !== undefined && PLAYER_FRAME_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function openExternally(url: string) {
  if (parseHttps(url)) {
    Linking.openURL(url);
  }
}

export function allowPlayerLoad({ url, isTopFrame }: ShouldStartLoadRequest) {
  if (url.startsWith("about:") || isPlayerPage(url) || isEmbed(url)) {
    return true;
  }
  if (isTopFrame === false) {
    return isPlayerFrame(url);
  }
  openExternally(url);
  return false;
}

export function openPlayerWindow(event: WebViewOpenWindowEvent) {
  openExternally(event.nativeEvent.targetUrl);
}
