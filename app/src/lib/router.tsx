import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from "react";

export type Route =
  | { name: "home" }
  | { name: "search"; term: string }
  | { name: "episode"; videoId: string; seconds: number | null; reading: boolean }
  | { name: "lore" }
  | { name: "loreEntry"; slug: string }
  | { name: "ranking" }
  | { name: "timeline" }
  | { name: "people" }
  | { name: "person"; slug: string }
  | { name: "higherLower" }
  | { name: "random" }
  | { name: "quiz" }
  | { name: "counter"; phrase: string }
  | { name: "soundboard" }
  | { name: "vault" }
  | { name: "vaultModeration" }
  | { name: "faq" }
  | { name: "feedback"; text: string; from: string }
  | { name: "notFound" };

const NAVIGATE_EVENT = "lekkopedia:navigate";

const STATIC_ROUTES: Record<string, Route> = {
  "/": { name: "home" },
  "/lekkopedia": { name: "lore" },
  "/ranking": { name: "ranking" },
  "/historia": { name: "timeline" },
  "/ludzie": { name: "people" },
  "/wyzej-nizej": { name: "higherLower" },
  "/losuj": { name: "random" },
  "/quiz": { name: "quiz" },
  "/soundboard": { name: "soundboard" },
  "/skarbiec": { name: "vault" },
  "/skarbiec/moderacja": { name: "vaultModeration" },
  "/faq": { name: "faq" },
};

function secondsParam(params: URLSearchParams) {
  const t = params.get("t");
  return t === null || Number.isNaN(Number(t)) ? null : Number(t);
}

function parseLocation(pathname: string, search: string): Route {
  const path = pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search);
  const segments = path.split("/").filter(Boolean).map(decodeURIComponent);
  if (STATIC_ROUTES[path]) {
    return STATIC_ROUTES[path];
  }
  if (segments[0] === "szukaj" && segments.length === 1) {
    return { name: "search", term: params.get("q") ?? "" };
  }
  if (path === "/zglos") {
    return { name: "feedback", text: params.get("tresc") ?? "", from: params.get("z") ?? "" };
  }
  if (segments[0] === "licznik" && segments.length === 1) {
    return { name: "counter", phrase: params.get("fraza") ?? "" };
  }
  if (segments[0] === "odcinek" && segments.length === 2) {
    return { name: "episode", videoId: segments[1], seconds: secondsParam(params), reading: params.get("tryb") === "czytanie" };
  }
  if (segments[0] === "lekkopedia" && segments.length === 2) {
    return { name: "loreEntry", slug: segments[1] };
  }
  if (segments[0] === "ludzie" && segments.length === 2) {
    return { name: "person", slug: segments[1] };
  }
  return { name: "notFound" };
}

function legacyHashTarget() {
  const hash = window.location.hash;
  return hash.startsWith("#/") ? hash.slice(1) : null;
}

function currentRoute() {
  return parseLocation(window.location.pathname, window.location.search);
}

export function navigate(href: string, options: { replace?: boolean } = {}) {
  if (options.replace) {
    window.history.replaceState(null, "", href);
  } else {
    window.history.pushState(null, "", href);
  }
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const legacy = legacyHashTarget();
    if (legacy) {
      navigate(legacy, { replace: true });
    }
    const update = () => setRoute(currentRoute());
    window.addEventListener("popstate", update);
    window.addEventListener(NAVIGATE_EVENT, update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(NAVIGATE_EVENT, update);
    };
  }, []);
  return route;
}

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function isInternal(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
}

export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || !isInternal(href) || !isPlainClick(event) || rest.target) {
      return;
    }
    event.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={handleClick} {...rest} />;
}

export const paths = {
  home: () => "/",
  search: (term: string) => `/szukaj?q=${encodeURIComponent(term)}`,
  episode: (videoId: string, seconds?: number | null) =>
    seconds === undefined || seconds === null ? `/odcinek/${videoId}` : `/odcinek/${videoId}?t=${Math.floor(seconds)}`,
  reading: (videoId: string) => `/odcinek/${videoId}?tryb=czytanie`,
  lore: () => "/lekkopedia",
  loreEntry: (slug: string) => `/lekkopedia/${slug}`,
  ranking: () => "/ranking",
  timeline: () => "/historia",
  people: () => "/ludzie",
  person: (slug: string) => `/ludzie/${slug}`,
  higherLower: () => "/wyzej-nizej",
  random: () => "/losuj",
  quiz: () => "/quiz",
  counter: (phrase?: string) => (phrase ? `/licznik?fraza=${encodeURIComponent(phrase)}` : "/licznik"),
  soundboard: () => "/soundboard",
  vault: () => "/skarbiec",
  vaultModeration: () => "/skarbiec/moderacja",
  faq: () => "/faq",
  feedback: (from: string, text?: string) => {
    const params = new URLSearchParams({ z: from });
    if (text) {
      params.set("tresc", text);
    }
    return `/zglos?${params}`;
  },
};

export function absoluteUrl(href: string) {
  return `${window.location.origin}${href}`;
}
