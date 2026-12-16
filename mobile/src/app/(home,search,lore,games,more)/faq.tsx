import * as WebBrowser from "expo-web-browser";
import { Stack } from "expo-router";
import { useState } from "react";
import { LayoutAnimation, Pressable, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { Loading, Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { useFaq } from "@/data/content";
import type { FaqEntry } from "@/data/types";
import { useNav } from "@/lib/nav";
import { useColors } from "@/theme";

const SHORT_LINK = /^https:\/\/youtu\.be\/([\w-]+)(?:\?t=(\d+))?$/;
const WATCH_LINK = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]+)(?:&t=(\d+)s?)?$/;

function episodeMoment(url: string) {
  const moment = url.match(SHORT_LINK) ?? url.match(WATCH_LINK);
  return moment ? { videoId: moment[1], seconds: moment[2] === undefined ? null : Number(moment[2]) } : null;
}

function Source({ url, title }: { url: string; title: string }) {
  const nav = useNav();
  const open = () => {
    const moment = episodeMoment(url);
    if (moment) {
      nav.episode(moment.videoId, moment.seconds);
    } else {
      WebBrowser.openBrowserAsync(url);
    }
  };
  return (
    <Text size={13} tone="accent" onPress={open} accessibilityRole="link">
      {title}
    </Text>
  );
}

function Sources({ entry }: { entry: FaqEntry }) {
  const sources = [{ url: entry.sourceUrl, title: entry.sourceTitle }, ...(entry.moreSources ?? [])];
  return (
    <Text size={13} tone="dim">
      {sources.length > 1 ? "Źródła: " : "Źródło: "}
      {sources.map((source, index) => (
        <Text key={source.url} size={13} tone="dim">
          {index > 0 && ", "}
          <Source url={source.url} title={source.title} />
        </Text>
      ))}
    </Text>
  );
}

function Question({ entry, open, onToggle }: { entry: FaqEntry; open: boolean; onToggle: () => void }) {
  const colors = useColors();
  return (
    <View style={[styles.item, { borderBottomColor: colors.line }]}>
      <Pressable onPress={onToggle} style={styles.summary} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text weight="semibold" size={17} style={styles.question}>
          {entry.question}
        </Text>
        <SymbolView name={open ? { ios: "chevron.up", android: "expand_less" } : { ios: "chevron.down", android: "expand_more" }} tintColor={colors.dim} size={14} />
      </Pressable>
      {open && (
        <View style={styles.answer}>
          <Text tone="soft">{entry.answer}</Text>
          <Sources entry={entry} />
        </View>
      )}
    </View>
  );
}

export default function Faq() {
  const entries = useFaq();
  const colors = useColors();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const toggle = (index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIndex((current) => (current === index ? null : index));
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: "Co ludzie googlują", headerLargeTitle: true }} />
      <Text size={17} tone="soft" style={styles.lead}>
        Najczęstsze pytania o Lekko Stronniczego. Każda odpowiedź ma źródło, zwykle konkretny moment w odcinku.
      </Text>
      {entries === undefined && <Loading />}
      <View style={[styles.list, { borderTopColor: colors.line }]}>
        {(entries ?? []).map((entry, index) => (
          <Question key={entry.question} entry={entry} open={openIndex === index} onToggle={() => toggle(index)} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: 16 },
  list: { borderTopWidth: StyleSheet.hairlineWidth },
  item: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 14 },
  summary: { flexDirection: "row", alignItems: "center", gap: 12 },
  question: { flex: 1 },
  answer: { gap: 8, marginTop: 8 },
});
