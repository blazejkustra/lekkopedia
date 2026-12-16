import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useQuoteSample } from "@/data/content";
import { useNav } from "@/lib/nav";
import { querySeed } from "@/lib/random";
import { useColors } from "@/theme";
import { Text } from "./Text";

const QUOTE_COUNT = 24;
const PIXELS_PER_SECOND = 40;

function daySeed() {
  const today = new Date();
  return today.getFullYear() * 10_000 + (today.getMonth() + 1) * 100 + today.getDate();
}

export function Ticker() {
  const colors = useColors();
  const nav = useNav();
  const seed = useMemo(() => querySeed(daySeed()), []);
  const quotes = useQuoteSample(QUOTE_COUNT, seed, true);
  const [trackWidth, setTrackWidth] = useState(0);
  const offset = useSharedValue(0);
  useEffect(() => {
    if (trackWidth === 0) {
      return;
    }
    const loopWidth = trackWidth / 2;
    offset.value = 0;
    offset.value = withRepeat(withTiming(-loopWidth, { duration: (loopWidth / PIXELS_PER_SECOND) * 1000, easing: Easing.linear }), -1);
    return () => cancelAnimation(offset);
  }, [trackWidth, offset]);
  const trackStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  if (!quotes || quotes.length === 0) {
    return <View style={[styles.ticker, { backgroundColor: colors.panel, borderColor: colors.line }]} />;
  }
  const loop = [...quotes, ...quotes];
  return (
    <View style={[styles.ticker, { backgroundColor: colors.panel, borderColor: colors.line }]} accessibilityLabel="Cytaty z odcinków">
      <Animated.View style={[styles.track, trackStyle]} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}>
        {loop.map((quote, index) => (
          <Pressable key={`${quote._id}-${index}`} onPress={() => nav.episode(quote.episode.videoId, quote.startSeconds)}>
            <Text size={13} tone="soft" numberOfLines={1}>
              „{quote.text}”
            </Text>
          </Pressable>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticker: { height: 34, overflow: "hidden", borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, justifyContent: "center" },
  track: { flexDirection: "row", gap: 40, position: "absolute", left: 0, paddingHorizontal: 12 },
});
