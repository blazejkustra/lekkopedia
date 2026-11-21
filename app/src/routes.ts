import { useEffect, useState } from "react";

export type Route =
  | { name: "list" }
  | { name: "episode"; videoId: string; seconds: number | null }
  | { name: "search"; term: string };

function parseHash(hash: string): Route {
  const [path, queryString = ""] = hash.replace(/^#/, "").split("?");
  const params = new URLSearchParams(queryString);
  const episodeMatch = path.match(/^\/odcinek\/([\w-]+)$/);
  if (episodeMatch) {
    const t = params.get("t");
    return { name: "episode", videoId: episodeMatch[1], seconds: t === null ? null : Number(t) };
  }
  if (path === "/szukaj") {
    return { name: "search", term: params.get("q") ?? "" };
  }
  return { name: "list" };
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function episodeHref(videoId: string, seconds?: number) {
  const suffix = seconds === undefined ? "" : `?t=${Math.floor(seconds)}`;
  return `#/odcinek/${videoId}${suffix}`;
}

export function searchHref(term: string) {
  return `#/szukaj?q=${encodeURIComponent(term)}`;
}
