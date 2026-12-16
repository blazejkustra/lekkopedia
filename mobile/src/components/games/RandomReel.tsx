import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Thumb } from "@/components/Thumb";
import type { GameEpisode } from "@/data/types";
import { thumbUrl } from "@/lib/site";

export const SPIN_MS = 1400;

type RandomReelProps = { frames: GameEpisode[]; height: number; onDone: () => void };

function tick() {
  Haptics.selectionAsync();
}

export function prefetchFrames(frames: GameEpisode[]) {
  Image.prefetch(frames.map((frame) => thumbUrl(frame.videoId, 640)));
}

/** A vertical strip of thumbnails that scrolls past the stage and stops on the last frame. */
export function RandomReel({ frames, height, onDone }: RandomReelProps) {
  const offset = useSharedValue(0);
  const distance = (frames.length - 1) * height;

  useEffect(() => {
    offset.value = 0;
    offset.value = withTiming(distance, { duration: SPIN_MS, easing: Easing.out(Easing.cubic) });
    const timer = setTimeout(onDone, SPIN_MS);
    return () => clearTimeout(timer);
  }, [frames, distance, offset, onDone]);

  useAnimatedReaction(
    () => Math.round(offset.value / height),
    (frame, previous) => {
      if (previous !== null && frame !== previous) {
        scheduleOnRN(tick);
      }
    },
  );

  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -offset.value }] }));

  return (
    <View style={[styles.window, { height }]} accessibilityLabel="losuję…">
      <Animated.View style={stripStyle}>
        {frames.map((frame, index) => (
          <Thumb key={`${frame.videoId}-${index}`} videoId={frame.videoId} large style={[styles.frame, { height }]} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  window: { overflow: "hidden", borderRadius: 12, borderCurve: "continuous" },
  frame: { borderRadius: 0, aspectRatio: undefined },
});
