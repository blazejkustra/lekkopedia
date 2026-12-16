import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";
import { GroupedList, GroupedRow } from "@/components/GroupedList";
import { Screen } from "@/components/Screen";
import { Sticker } from "@/components/Sticker";
import { Text } from "@/components/Text";
import { useGamePool } from "@/data/content";
import { countLabel } from "@/lib/format";
import { paths, useNav } from "@/lib/nav";
import { SITE_URL } from "@/lib/site";

function ArchiveCount() {
  const pool = useGamePool();
  if (!pool) {
    return null;
  }
  return (
    <Text mono size={12} tone="dim">
      {countLabel(pool.length, "film", "filmy", "filmów")} w archiwum
    </Text>
  );
}

export default function More() {
  const nav = useNav();
  return (
    <Screen>
      <GroupedList header="Archiwum">
        <GroupedRow icon={{ ios: "person.2", android: "group" }} title="Ludzie" subtitle="Kto bywa w odcinkach" onPress={() => nav.push(paths.people())} />
        <GroupedRow icon={{ ios: "calendar", android: "calendar_month" }} title="Historia" subtitle="Historia kanału" onPress={() => nav.push(paths.timeline())} />
        <GroupedRow icon={{ ios: "trophy", android: "trophy" }} title="Ranking" onPress={() => nav.push(paths.ranking())} />
        <GroupedRow icon={{ ios: "photo.on.rectangle", android: "photo_library" }} title="Skarbiec" subtitle="Memy i fanarty" onPress={() => nav.push(paths.vault())} />
        <GroupedRow icon={{ ios: "questionmark.circle", android: "help" }} title="FAQ" subtitle="Co ludzie googlują" onPress={() => nav.push(paths.faq())} />
      </GroupedList>
      <GroupedList
        header="Lekkopedia"
        footer="Zgłaszanie uwag działa na stronie. W aplikacji archiwum jest tylko do czytania."
      >
        <GroupedRow icon={{ ios: "safari", android: "public" }} title="Otwórz stronę" subtitle="lekkopedia.blazejkustra.com" onPress={() => WebBrowser.openBrowserAsync(SITE_URL)} />
        <GroupedRow icon={{ ios: "exclamationmark.bubble", android: "feedback" }} title="Zgłoś uwagę albo błąd" disabled />
      </GroupedList>
      <View style={styles.about}>
        <Sticker name="smiech-mikrofon" height={110} tilt={-4} />
        <Text size={14} tone="dim" style={styles.aboutText}>
          Archiwum fanowskie Lekko Stronniczego. Transkrypcje z automatycznych napisów YouTube, więc chłop czasem przekręci słowo.
        </Text>
        <ArchiveCount />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  about: { alignItems: "center", gap: 10, marginTop: 32 },
  aboutText: { textAlign: "center" },
});
