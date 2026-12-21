import { RankedRow } from "@/components/RankedRow";
import { Text } from "@/components/Text";
import type { Person } from "@/data/types";
import { episodesLabel } from "@/lib/format";
import { ROLE_LABELS, yearsLabel } from "./roles";

type PersonRowProps = { person: Person; share: number | null; onPress: () => void };

export function PersonRow({ person, share, onPress }: PersonRowProps) {
  return (
    <RankedRow title={person.name} count={person.episodeCount} countLabel={episodesLabel(person.episodeCount)} share={share} onPress={onPress}>
      <Text variant="meta" tone="ink2">
        {ROLE_LABELS[person.role]}, {yearsLabel(person)}
      </Text>
    </RankedRow>
  );
}
