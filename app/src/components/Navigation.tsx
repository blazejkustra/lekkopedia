import { useCallback, useEffect, useRef, useState } from "react";
import { useGamePool, useSoundboard } from "../data/content.ts";
import { countLabel } from "../lib/format.ts";
import { Link, paths, useRoute } from "../lib/router.tsx";
import { FeedbackLink } from "./FeedbackLink.tsx";

export type NavItem = { href: string; label: string; description?: string };

export const SECTIONS: NavItem[] = [
  { href: paths.search(""), label: "Szukaj" },
  { href: paths.lore(), label: "Lekkopedia" },
  { href: paths.ranking(), label: "Ranking" },
  { href: paths.people(), label: "Ludzie" },
  { href: paths.timeline(), label: "Historia" },
  { href: paths.vault(), label: "Skarbiec" },
  { href: paths.faq(), label: "FAQ" },
];

const BASE_GAMES: NavItem[] = [
  { href: paths.random(), label: "Losuj moment", description: "Jedna przypadkowa minuta z archiwum." },
  { href: paths.quiz(), label: "Quiz dla fanów", description: "Dziesięć pytań, łatwych albo trudnych." },
  { href: paths.higherLower(), label: "Wyżej czy niżej", description: "Który odcinek ma więcej wyświetleń?" },
  { href: paths.counter(), label: "Ile razy padło", description: "Policz dowolną frazę we wszystkich odcinkach." },
];

const SOUNDBOARD: NavItem = { href: paths.soundboard(), label: "Soundboard", description: "Najlepsze dźwięki z odcinków." };

export function useGames() {
  const clips = useSoundboard();
  return clips && clips.length > 0 ? [...BASE_GAMES, SOUNDBOARD] : BASE_GAMES;
}

function pathOf(href: string) {
  return href.split("?")[0];
}

function useCurrentPath() {
  useRoute();
  return window.location.pathname;
}

function isCurrent(href: string, current: string) {
  const path = pathOf(href);
  return path === "/" ? current === "/" : current === path || current.startsWith(`${path}/`);
}

type Panel = "games" | "menu" | null;

function useCloseOnEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
}

function useCloseOnOutsideTap(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [ref, open, close]);
}

function useCloseOnRouteChange(close: () => void) {
  const route = useRoute();
  const location = `${window.location.pathname}${window.location.search}`;
  useEffect(() => {
    close();
  }, [route, location, close]);
}

function GameList({ games, onPick }: { games: NavItem[]; onPick: () => void }) {
  return (
    <ul className="game-list">
      {games.map((game) => (
        <li key={game.href}>
          <Link href={game.href} onClick={onPick}>
            <strong>{game.label}</strong>
            <span>{game.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function MobileMenu({ current, onPick }: { current: string; onPick: () => void }) {
  const games = useGames();
  return (
    <div className="mobile-menu" id="menu-panel">
      <ul className="mobile-sections">
        {SECTIONS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} onClick={onPick} aria-current={isCurrent(item.href, current) ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mobile-games-title">Zagraj</h2>
      <GameList games={games} onPick={onPick} />
      <FeedbackLink className="mobile-feedback" onClick={onPick}>
        Zgłoś uwagę albo błąd
      </FeedbackLink>
      <ArchiveCount />
    </div>
  );
}

function ArchiveCount() {
  const pool = useGamePool();
  if (!pool) {
    return null;
  }
  return <span className="topbar-stats">{countLabel(pool.length, "film", "filmy", "filmów")} w archiwum</span>;
}

export function TopBar() {
  const [panel, setPanel] = useState<Panel>(null);
  const games = useGames();
  const current = useCurrentPath();
  const ref = useRef<HTMLElement>(null);
  const close = useCallback(() => setPanel(null), []);
  const toggle = (next: Exclude<Panel, null>) => setPanel((open) => (open === next ? null : next));
  useCloseOnEscape(panel !== null, close);
  useCloseOnOutsideTap(ref, panel !== null, close);
  useCloseOnRouteChange(close);
  const gamesActive = games.some((game) => isCurrent(game.href, current));
  return (
    <header className="topbar" ref={ref}>
      <div className="topbar-row">
        <Link className="brand" href={paths.home()} onClick={close}>
          lekkopedia
        </Link>
        <nav className="topbar-links" aria-label="Główne">
          {SECTIONS.map((item) => (
            <Link key={item.href} href={item.href} aria-current={isCurrent(item.href, current) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="topbar-end">
          <ArchiveCount />
          <button
            type="button"
            className={gamesActive ? "play-button is-current" : "play-button"}
            aria-expanded={panel === "games"}
            aria-controls="games-panel"
            onClick={() => toggle("games")}
          >
            Zagraj
          </button>
          <button type="button" className="menu-button" aria-expanded={panel === "menu"} aria-controls="menu-panel" onClick={() => toggle("menu")}>
            {panel === "menu" ? "Zamknij" : "Menu"}
          </button>
        </div>
      </div>
      {panel === "games" && (
        <div className="games-panel-frame">
          <div className="games-panel" id="games-panel">
            <GameList games={games} onPick={close} />
          </div>
        </div>
      )}
      {panel === "menu" && <MobileMenu current={current} onPick={close} />}
    </header>
  );
}
