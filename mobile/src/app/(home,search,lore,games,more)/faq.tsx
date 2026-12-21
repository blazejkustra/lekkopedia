import * as WebBrowser from "expo-web-browser";
import { Stack } from "expo-router";
import { useState } from "react";
import { LayoutAnimation, Pressable, StyleSheet, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { Lead, Loading, Screen } from "@/components/Screen";
import { ListStart } from "@/components/Section";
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

function Source({ url, title, last }: { url: string; title: string; last: boolean }) {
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
    <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={title} style={styles.source}>
      <Text variant="meta" tone="ink2">
        <Text variant="meta" tone="ink2" underline>
          {title}
        </Text>
        {last ? "" : ","}
      </Text>
    </Pressable>
  );
}

function Sources({ entry }: { entry: FaqEntry }) {
  const sources = [{ url: entry.sourceUrl, title: entry.sourceTitle }, ...(entry.moreSources ?? [])];
  return (
    <View style={styles.sources}>
      <Text variant="meta" tone="ink2">
        {sources.length > 1 ? "Źródła:" : "Źródło:"}
      </Text>
      {sources.map((source, index) => (
        <Source key={source.url} url={source.url} title={source.title} last={index === sources.length - 1} />
      ))}
    </View>
  );
}

function Question({ entry, open, onToggle, first }: { entry: FaqEntry; open: boolean; onToggle: () => void; first: boolean }) {
  const colors = useColors();
  return (
    <View style={[styles.item, !first && { borderTopWidth: 1, borderTopColor: colors.line }]}>
      <Pressable onPress={onToggle} style={styles.summary} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        {({ pressed }) => (
          <>
            <Text variant="h3" underline={pressed} style={styles.question}>
              {entry.question}
            </Text>
            <SymbolView name={open ? { ios: "chevron.up", android: "expand_less" } : { ios: "chevron.down", android: "expand_more" }} tintColor={colors.ink2} size={14} />
          </>
        )}
      </Pressable>
      {open && (
        <View style={styles.answer}>
          <Text>{entry.answer}</Text>
          <Sources entry={entry} />
        </View>
      )}
    </View>
  );
}

export default function Faq() {
  const entries = useFaq();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const toggle = (index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIndex((current) => (current === index ? null : index));
  };
  return (
    <Screen testID="faq-screen">
      <Stack.Screen options={{ title: "Co ludzie googlują", headerLargeTitle: true }} />
      <Lead>Najczęstsze pytania o Lekko Stronniczego. Każda odpowiedź ma źródło, zwykle konkretny moment w odcinku.</Lead>
      {entries === undefined && <Loading />}
      <ListStart />
      {(entries ?? []).map((entry, index) => (
        <Question key={entry.question} entry={entry} open={openIndex === index} onToggle={() => toggle(index)} first={index === 0} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingBottom: 4 },
  summary: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 12 },
  question: { flex: 1 },
  answer: { gap: 4, paddingBottom: 12 },
  sources: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6 },
  source: { minHeight: 44, justifyContent: "center" },
});
