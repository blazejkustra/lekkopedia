import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { thumbUrl, youtubeThumbUrl } from "@/lib/site";
import { useColors } from "@/theme";
import { Text } from "./Text";

type ThumbProps = {
  videoId: string;
  title?: string;
  badge?: ReactNode;
  large?: boolean;
  width?: number;
  style?: StyleProp<ViewStyle>;
};

export function Thumb({ videoId, title, badge, large = false, width, style }: ThumbProps) {
  const colors = useColors();
  const [fallback, setFallback] = useState(false);
  const uri = fallback ? youtubeThumbUrl(videoId) : thumbUrl(videoId, large ? 640 : 320);
  return (
    <View style={[styles.frame, { backgroundColor: colors.panel }, width ? { width } : null, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        recyclingKey={videoId}
        accessibilityLabel={title}
        onError={() => setFallback(true)}
      />
      {badge !== undefined && badge !== null && (
        <View style={styles.badge}>
          {typeof badge === "string" ? (
            <Text mono size={11} style={styles.badgeText}>
              {badge}
            </Text>
          ) : (
            badge
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 16 / 9, borderRadius: 8, overflow: "hidden", borderCurve: "continuous" },
  badge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    backgroundColor: "rgba(10,10,10,0.82)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeText: { color: "#fff", lineHeight: 15 },
});
