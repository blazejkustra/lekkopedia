import { useEffect, type ReactNode } from "react";
import { Link } from "../lib/router.tsx";
import { FeedbackLink } from "./FeedbackLink.tsx";
import { useTheme, type Theme } from "../lib/theme.ts";
import { ArchiveCount, SECTIONS, TopBar, useGames, type NavItem } from "./Navigation.tsx";

function FooterList({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <div className="footer-group">
      <h2>{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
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
    <button type="button" className="text-button theme-toggle" onClick={onToggle} aria-label={label}>
      {theme === "light" ? <MoonIcon /> : <SunIcon />}
      {theme === "light" ? "Ciemny motyw" : "Jasny motyw"}
    </button>
  );
}

function Footer({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const games = useGames();
  return (
    <footer className="footer">
      <div className="footer-links">
        <FooterList title="Archiwum" items={SECTIONS} />
        <FooterList title="Zagraj" items={games} />
      </div>
      <div className="footer-bottom">
        <p className="footer-note">
          Archiwum fanowskie Lekko Stronniczego. Transkrypcje z automatycznych napisów YouTube, więc chłop czasem przekręci słowo.{" "}
          <FeedbackLink className="footer-feedback">Zgłoś uwagę</FeedbackLink>
        </p>
        <div className="footer-end">
          <ArchiveCount />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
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
      <TopBar />
      <main className="main">{children}</main>
      <Footer theme={theme} onToggleTheme={toggle} />
    </div>
  );
}
