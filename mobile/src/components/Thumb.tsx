import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { thumbUrl, youtubeThumbUrl } from "@/lib/site";
import { useColors } from "@/theme";
import { CaptionBox } from "./Caption";

type ThumbProps = {
  videoId: string;
  title?: string;
  badge?: string;
  large?: boolean;
  width?: number;
  fade?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Thumb({ videoId, title, badge, large = false, width, fade = true, style }: ThumbProps) {
  const colors = useColors();
  const [fallback, setFallback] = useState(false);
  const uri = fallback ? youtubeThumbUrl(videoId) : thumbUrl(videoId, large ? 640 : 320);
  return (
    <View style={[styles.frame, { backgroundColor: colors.surface }, width ? { width } : null, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={fade ? 150 : 0}
        recyclingKey={videoId}
        accessibilityLabel={title}
        onError={() => setFallback(true)}
      />
      {badge ? (
        <CaptionBox weight="regular" style={styles.badge}>
          {badge}
        </CaptionBox>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 9, overflow: "hidden" },
  badge: { position: "absolute", right: 4, bottom: 4, paddingVertical: 0, paddingHorizontal: 5 },
});
