import { useEffect, useState, type ReactNode } from "react";
import { useSoundboard } from "../data/content.ts";
import { ARCHIVE_STATS } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";
import { useTheme, type Theme } from "../lib/theme.ts";
import { Ticker } from "./Ticker.tsx";

type NavItem = { href: string; label: string };

const PRIMARY: NavItem[] = [
  { href: paths.search(""), label: "Szukaj" },
  { href: paths.lore(), label: "Lekkopedia" },
  { href: paths.people(), label: "Ludzie" },
  { href: paths.timeline(), label: "Historia" },
  { href: paths.vault(), label: "Skarbiec" },
];

const ARCHIVE: NavItem[] = [
  { href: paths.ranking(), label: "Ranking" },
  { href: paths.counter(), label: "Ile razy padło" },
  { href: paths.faq(), label: "FAQ" },
];

const GAMES: NavItem[] = [
  { href: paths.random(), label: "Losuj moment" },
  { href: paths.higherLower(), label: "Wyżej czy niżej" },
  { href: paths.quiz(), label: "Quiz dla fanów" },
];

const SOUNDBOARD: NavItem = { href: paths.soundboard(), label: "Soundboard" };

function useGames() {
  const clips = useSoundboard();
  return clips && clips.length > 0 ? [...GAMES, SOUNDBOARD] : GAMES;
}

function NavList({ title, items, onPick }: { title: string; items: NavItem[]; onPick: () => void }) {
  return (
    <div className="nav-group">
      <p className="nav-group-title">{title}</p>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} onClick={onPick}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function useCloseOnNavigate(close: () => void) {
  useEffect(() => {
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, [close]);
}

function TopBar() {
  const [open, setOpen] = useState(false);
  const games = useGames();
  const close = () => setOpen(false);
  useCloseOnNavigate(close);
  return (
    <header className="topbar">
      <div className="topbar-row">
        <Link className="brand" href={paths.home()}>
          lekkopedia
        </Link>
        <nav className="topbar-links" aria-label="Główne">
          {PRIMARY.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <span className="topbar-stats">
          {ARCHIVE_STATS.episodes} odcinków / {ARCHIVE_STATS.hours} h
        </span>
        <button type="button" className="menu-button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Zamknij" : "Menu"}
        </button>
      </div>
      {open && (
        <div className="menu-panel">
          <NavList title="Archiwum" items={[...PRIMARY, ...ARCHIVE]} onPick={close} />
          <NavList title="Zabawy" items={games} onPick={close} />
        </div>
      )}
    </header>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const label = theme === "light" ? "Przełącz na ciemny motyw" : "Przełącz na jasny motyw";
  return (
    <button type="button" className="theme-toggle" onClick={onToggle} aria-label={label} title={label}>
      {theme === "light" ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

function Footer({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const games = useGames();
  return (
    <footer className="footer">
      <div className="footer-links">
        <NavList title="Archiwum" items={[...PRIMARY, ...ARCHIVE]} onPick={() => undefined} />
        <NavList title="Zabawy" items={games} onPick={() => undefined} />
      </div>
      <div className="footer-bottom">
        <span>
          Archiwum fanowskie Lekko Stronniczego. Transkrypcje z automatycznych napisów YouTube, więc chłop czasem przekręci słowo.
        </span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme();
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <div className="app">
      <Ticker />
      <TopBar />
      <main className="main">{children}</main>
      <Footer theme={theme} onToggleTheme={toggle} />
    </div>
  );
}
