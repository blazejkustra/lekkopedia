import { Stack } from "expo-router";
import { unstable_getMaterialSymbolSourceAsync, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import { useEffect, useState } from "react";
import { Platform, type ImageSourcePropType } from "react-native";
import { useColors } from "@/theme";

type HeaderButtonProps = { sf: SFSymbol; md: AndroidSymbol; label: string; onPress: () => void };

function useMaterialSymbolSource(name: AndroidSymbol) {
  const [source, setSource] = useState<ImageSourcePropType | null>(null);
  useEffect(() => {
    if (Platform.OS === "android") {
      unstable_getMaterialSymbolSourceAsync(name, 24, "white").then(setSource);
    }
  }, [name]);
  return source;
}

function AndroidHeaderButton({ md, label, onPress }: Omit<HeaderButtonProps, "sf">) {
  const colors = useColors();
  const icon = useMaterialSymbolSource(md);
  if (!icon) {
    return null;
  }
  return (
    <Stack.Toolbar placement="right" tintColor={colors.text}>
      <Stack.Toolbar.Button icon={icon} accessibilityLabel={label} onPress={onPress} />
    </Stack.Toolbar>
  );
}

export function HeaderButton({ sf, md, label, onPress }: HeaderButtonProps) {
  if (Platform.OS === "android") {
    return <AndroidHeaderButton md={md} label={label} onPress={onPress} />;
  }
  if (Platform.OS !== "ios") {
    return null;
  }
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon={sf} accessibilityLabel={label} onPress={onPress} />
    </Stack.Toolbar>
  );
}
