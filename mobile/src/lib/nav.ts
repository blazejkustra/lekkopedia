import { useRouter, useSegments, type Href } from "expo-router";

export type TabGroup = "(home)" | "(search)" | "(lore)" | "(games)" | "(more)";

const TAB_GROUPS: TabGroup[] = ["(home)", "(search)", "(lore)", "(games)", "(more)"];

function currentGroup(segments: string[]): TabGroup {
  const first = segments[0] as TabGroup | undefined;
  return first && TAB_GROUPS.includes(first) ? first : "(home)";
}

function withQuery(path: string, params: Record<string, string | number | null | undefined>) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join("&");
  return query ? `${path}?${query}` : path;
}

export const paths = {
  episode: (videoId: string, seconds?: number | null) =>
    withQuery(`/odcinek/${videoId}`, { t: seconds === null || seconds === undefined ? null : Math.floor(seconds) }),
  loreEntry: (slug: string) => `/lekkopedia/${slug}`,
  ranking: () => "/ranking",
  people: () => "/ludzie",
  person: (slug: string) => `/ludzie/${slug}`,
  timeline: () => "/historia",
  vault: () => "/skarbiec",
  vaultAdd: () => "/skarbiec-dodaj",
  vaultRules: () => "/skarbiec-zasady",
  feedback: () => "/uwagi",
  faq: () => "/faq",
  quiz: () => "/quiz",
  higherLower: () => "/wyzej-nizej",
  random: () => "/losuj",
  counter: (phrase?: string) => withQuery("/licznik", { fraza: phrase }),
};

/** Stack screens live in every tab; this keeps a push inside the tab the user is in. */
export function useNav() {
  const router = useRouter();
  const group = currentGroup(useSegments());
  const push = (path: string) => router.push(`/${group}${path}` as Href);
  return {
    push,
    episode: (videoId: string, seconds?: number | null) => push(paths.episode(videoId, seconds)),
    loreEntry: (slug: string) => push(paths.loreEntry(slug)),
    person: (slug: string) => push(paths.person(slug)),
    search: (term: string) => router.navigate(withQuery("/szukaj", { q: term }) as Href),
    tab: (tab: TabGroup) => router.navigate(`/${tab}` as Href),
  };
}
