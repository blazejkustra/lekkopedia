import { useState } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "lekkopedia-motyw";
const DEFAULT_THEME: Theme = "light";

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

function readStoredTheme(): Theme {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function storeTheme(theme: Theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(readStoredTheme);
  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    storeTheme(next);
    setTheme(next);
  };
  return { theme, toggle };
}
