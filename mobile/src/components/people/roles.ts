import type { Person, PersonRole } from "@/data/types";

export const ROLE_LABELS: Record<PersonRole, string> = { host: "prowadzący", guest: "gość", mentioned: "wspominany" };

export type RoleFilterValue = PersonRole | "all";

export const ROLE_OPTIONS: Array<{ value: RoleFilterValue; label: string }> = [
  { value: "all", label: "wszyscy" },
  { value: "host", label: ROLE_LABELS.host },
  { value: "guest", label: ROLE_LABELS.guest },
  { value: "mentioned", label: ROLE_LABELS.mentioned },
];

export function foldName(value: string) {
  return value
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function matchesQuery(person: Person, query: string) {
  const needle = foldName(query.trim());
  return !needle || [person.name, ...person.aliases].some((name) => foldName(name).includes(needle));
}

export function matchesRole(person: Person, role: RoleFilterValue) {
  return role === "all" || person.role === role;
}

export function yearsLabel(person: Person) {
  const first = person.firstDate?.slice(0, 4);
  const last = person.lastDate?.slice(0, 4);
  if (!first || !last) {
    return first ?? last ?? "";
  }
  return first === last ? first : `${first} do ${last}`;
}
