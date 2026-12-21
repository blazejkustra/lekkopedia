import { StyleSheet, View } from "react-native";
import { GroupedList, GroupedRow } from "@/components/GroupedList";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { useGamePool } from "@/data/content";
import { CONTACT_EMAIL, PRIVACY_URL, SUPPORT_URL, openPage, writeEmail } from "@/lib/contact";
import { countLabel } from "@/lib/format";
import { paths, useNav } from "@/lib/nav";
import { SITE_URL } from "@/lib/site";

function ArchiveCount() {
  const pool = useGamePool();
  if (!pool) {
    return null;
  }
  return (
    <Text variant="meta" tone="ink2">
      {countLabel(pool.length, "film", "filmy", "filmów")} w archiwum
    </Text>
  );
}

export default function More() {
  const nav = useNav();
  return (
    <Screen testID="more-screen">
      <GroupedList header="Archiwum">
        <GroupedRow icon={{ ios: "person.2", android: "group" }} title="Ludzie" subtitle="Kto bywa w odcinkach" onPress={() => nav.push(paths.people())} />
        <GroupedRow icon={{ ios: "calendar", android: "calendar_month" }} title="Historia" subtitle="Historia kanału" onPress={() => nav.push(paths.timeline())} />
        <GroupedRow icon={{ ios: "trophy", android: "trophy" }} title="Ranking" onPress={() => nav.push(paths.ranking())} />
        <GroupedRow icon={{ ios: "photo.on.rectangle", android: "photo_library" }} title="Skarbiec" subtitle="Memy i fanarty" onPress={() => nav.push(paths.vault())} />
        <GroupedRow icon={{ ios: "questionmark.circle", android: "help" }} title="FAQ" subtitle="Co ludzie googlują" onPress={() => nav.push(paths.faq())} />
      </GroupedList>
      <GroupedList header="Lekkopedia">
        <GroupedRow icon={{ ios: "safari", android: "public" }} title="Otwórz stronę" subtitle="lekkopedia.blazejkustra.com" onPress={() => openPage(SITE_URL)} />
        <GroupedRow icon={{ ios: "exclamationmark.bubble", android: "feedback" }} title="Zgłoś uwagę albo błąd" onPress={() => nav.push(paths.feedback())} />
      </GroupedList>
      <GroupedList header="Pomoc i prywatność">
        <GroupedRow icon={{ ios: "lifepreserver", android: "support" }} title="Pomoc" subtitle="Najczęstsze pytania o aplikację" onPress={() => openPage(SUPPORT_URL)} />
        <GroupedRow icon={{ ios: "lock.shield", android: "privacy_tip" }} title="Polityka prywatności" onPress={() => openPage(PRIVACY_URL)} />
        <GroupedRow icon={{ ios: "envelope", android: "mail" }} title="Kontakt" subtitle={CONTACT_EMAIL} onPress={writeEmail} />
      </GroupedList>
      <View style={styles.about}>
        <Text variant="meta" tone="ink2">
          Nieoficjalne archiwum fanowskie Lekko Stronniczego, zrobione za zgodą kanału. Transkrypcje z automatycznych napisów YouTube, więc chłop czasem przekręci słowo.
        </Text>
        <ArchiveCount />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  about: { gap: 8, marginTop: 32 },
});
