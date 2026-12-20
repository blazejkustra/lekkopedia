import { Alert } from "react-native";
import { useVaultReport } from "@/data/content";
import type { VaultItem } from "@/data/types";
import { choose, confirm } from "@/lib/choose";
import { CONTACT_EMAIL } from "@/lib/contact";
import { convexErrorMessage } from "@/lib/convexError";
import { blockAuthor, hideItem } from "@/lib/vaultHidden";

const REPORT_REASONS = ["Obraźliwe albo nieodpowiednie", "Spam albo reklama", "Narusza czyjeś prawa"];
const BLOCK_REASON = "Zablokowany autor";
const REPORT_FAILED = `Obrazek jest u ciebie ukryty. Napisz na ${CONTACT_EMAIL}, a sprawdzimy go ręcznie.`;

export function useVaultActions() {
  const sendReport = useVaultReport();

  const report = (item: VaultItem, reason: string) => {
    sendReport(item._id, reason).catch((error: unknown) => {
      Alert.alert("Nie udało się wysłać zgłoszenia", convexErrorMessage(error, REPORT_FAILED));
    });
  };

  const reportItem = (item: VaultItem, onHidden?: () => void) => {
    choose(
      "Co jest nie tak?",
      REPORT_REASONS.map((reason) => ({
        label: reason,
        onPress: () => {
          hideItem(item._id);
          onHidden?.();
          report(item, reason);
        },
      })),
    );
  };

  const blockItemAuthor = (item: VaultItem, onHidden?: () => void) => {
    const authorHash = item.authorHash;
    if (!authorHash) {
      return;
    }
    confirm("Zablokować autora?", "Nie zobaczysz już nic od tej osoby w skarbcu. Sprawdzimy też ten obrazek.", "Zablokuj", () => {
      blockAuthor(authorHash);
      onHidden?.();
      report(item, BLOCK_REASON);
    });
  };

  const openMenu = (item: VaultItem, onHidden?: () => void) => {
    const reportChoice = { label: "Zgłoś", onPress: () => reportItem(item, onHidden) };
    const blockChoice = { label: "Zablokuj autora", destructive: true, onPress: () => blockItemAuthor(item, onHidden) };
    choose(item.title, item.authorHash ? [reportChoice, blockChoice] : [reportChoice]);
  };

  return { openMenu, reportItem, blockItemAuthor };
}
