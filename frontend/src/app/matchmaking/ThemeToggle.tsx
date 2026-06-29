"use client";
import React, { useEffect, useState, useId } from "react";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  /** When true, renders only the icon button (for use inside the header). */
  compact?: boolean;
}

export default function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const toggleId = useId();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vv_theme");
      const prefersDark =
        window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const initial = saved ? saved === "dark" : prefersDark;
      setDark(initial);
      document.documentElement.dataset.theme = initial ? "dark" : "light";
    } catch {
      // localStorage / matchMedia unavailable — default to light mode.
    } finally {
      setMounted(true);
    }
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("vv_theme", next ? "dark" : "light");
    } catch {
      // Private browsing / storage disabled.
    }
  };

  if (!mounted) {
    // Avoid hydration mismatch — render an empty placeholder until client is ready.
    return (
      <div
        className="icon-btn"
        style={{ opacity: 0 }}
        aria-hidden="true"
      />
    );
  }

  // Compact variant — single icon button (used in the header)
  if (compact) {
    return (
      <button
        className="icon-btn"
        onClick={toggle}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
      >
        {dark ? (
          <Moon className="w-[17px] h-[17px]" style={{ color: "var(--color-secondary)" }} />
        ) : (
          <Sun className="w-[17px] h-[17px]" style={{ color: "var(--brand-gold-deep)" }} />
        )}
      </button>
    );
  }

  // Full toggle with sun/moon icons flanking a switch (used in settings / sidebar)
  return (
    <div className="flex items-center gap-2.5" role="group" aria-label="Colour theme">
      <Sun
        className="w-4 h-4 transition-opacity"
        aria-hidden="true"
        style={{
          color: dark ? "var(--color-text-light)" : "var(--brand-gold-deep)",
          opacity: dark ? 0.45 : 1,
        }}
      />
      <label
        htmlFor={toggleId}
        className="toggle-wrapper cursor-pointer"
        title={dark ? "Switch to light mode" : "Switch to dark mode"}
      >
        <input
          id={toggleId}
          type="checkbox"
          checked={dark}
          onChange={toggle}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        />
        <span className="toggle-track" />
      </label>
      <Moon
        className="w-4 h-4 transition-opacity"
        aria-hidden="true"
        style={{
          color: dark ? "var(--color-secondary)" : "var(--color-text-light)",
          opacity: dark ? 1 : 0.45,
        }}
      />
    </div>
  );
}