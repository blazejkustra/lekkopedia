import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { thumbUrl } from "@/lib/site";
import { openYouTube } from "@/lib/youtube";
import { PLAYER_BASE_URL, playerHtml, seekScript, type PlayerMessage } from "./playerHtml";
import { allowPlayerLoad, openPlayerWindow } from "./playerNavigation";

const READY_TIMEOUT_MS = 15_000;

export function usePlayer(initialSeconds: number | null) {
  const webViewRef = useRef<WebView<object>>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(initialSeconds);
  const seek = useCallback((seconds: number) => {
    webViewRef.current?.injectJavaScript(seekScript(seconds));
    setCurrentTime(Math.floor(seconds));
  }, []);
  return { webViewRef, currentTime, setCurrentTime, seek };
}

function parseMessage(event: WebViewMessageEvent): PlayerMessage | null {
  try {
    return JSON.parse(event.nativeEvent.data) as PlayerMessage;
  } catch {
    return null;
  }
}

function useReadyTimeout(ready: boolean, onTimeout: () => void) {
  useEffect(() => {
    if (ready) {
      return;
    }
    const timer = setTimeout(onTimeout, READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [ready, onTimeout]);
}

type PlayerProps = {
  videoId: string;
  startSeconds: number | null;
  currentTime: number | null;
  webViewRef: React.RefObject<WebView<object> | null>;
  onTime: (seconds: number) => void;
};

export function Player({ videoId, startSeconds, currentTime, webViewRef, onTime }: PlayerProps) {
  const [initialStart] = useState(startSeconds ?? 0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = useMemo(() => ({ html: playerHtml(videoId, initialStart), baseUrl: PLAYER_BASE_URL }), [videoId, initialStart]);
  const fail = useCallback(() => setFailed(true), []);
  useReadyTimeout(ready || failed, fail);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event);
    if (message?.type === "ready") {
      setReady(true);
    } else if (message?.type === "time") {
      onTime(message.seconds);
    } else if (message?.type === "error") {
      console.warn(`[EpisodePlayer] YouTube embed error ${message.code} for ${videoId}`);
      setFailed(true);
    }
  };

  if (failed) {
    return <PlayerFallback videoId={videoId} seconds={currentTime ?? initialStart} />;
  }
  return (
    <View style={styles.frame}>
      <WebView<object>
        ref={webViewRef}
        source={source}
        style={styles.webView}
        originWhitelist={["https://*", "about:*"]}
        onShouldStartLoadWithRequest={allowPlayerLoad}
        onOpenWindow={openPlayerWindow}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        allowsFullscreenVideo
        scrollEnabled={false}
        bounces={false}
        onMessage={onMessage}
        onError={fail}
        onHttpError={fail}
      />
    </View>
  );
}

function PlayerFallback({ videoId, seconds }: { videoId: string; seconds: number }) {
  return (
    <Pressable
      style={[styles.frame, styles.centered]}
      onPress={() => openYouTube(videoId, seconds)}
      accessibilityRole="button"
      accessibilityLabel="Odtwórz w YouTube"
    >
      <Image source={{ uri: thumbUrl(videoId, 640) }} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={styles.playOverlay}>
        <SymbolView name={{ ios: "play.fill", android: "play_arrow" }} size={28} tintColor="#fff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000" },
  centered: { alignItems: "center", justifyContent: "center" },
  webView: { flex: 1, backgroundColor: "#000" },
  playOverlay: {
    width: 64,
    height: 48,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
});
