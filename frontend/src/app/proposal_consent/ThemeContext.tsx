"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { getAccountPreference } from "./marriage_seeker/lib/settingsApi";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  ready: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Whole-dashboard theme — wraps DashboardShell (the shared chrome for every
 * marriage_seeker page), so picking Dark/Light in Settings > App
 * Preferences re-skins the sidebar, header, and every page underneath, not
 * just the Settings section. Scoped to marriage_seeker only: wedding_seeker
 * and family_member use their own separate shells and are untouched.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // No auth guard exists on these routes, so this can mount without a
    // session token (direct URL visit, expired session). Skip the fetch
    // rather than hitting the authenticated endpoint and 401ing.
    if (typeof window === "undefined" || !localStorage.getItem("access_token")) {
      setReady(true);
      return;
    }
    (async () => {
      try {
        const pref = await getAccountPreference();
        setTheme(pref.theme);
      } catch (err) {
        console.error("Failed to load theme preference", err);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, ready }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
