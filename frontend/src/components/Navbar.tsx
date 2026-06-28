"use client";
import React, { useState, useId } from "react";
import { Search, User, ChevronDown, Sun, Moon, Bell } from "lucide-react";
import ThemeToggle from "../ThemeToggle";

interface Profile {
  id: string;
  seeker_code: string;
  gender: string;
  profession: string;
  location: string;
}

interface NavbarProps {
  profiles: Profile[];
  selectedProfileId: string;
  onSelectProfile: (id: string) => void;
  onSearch?: (query: string) => void;
  notifCount?: number;
}

/** Extracts the 2-letter monogram from a seeker code like "SEEKER-AB12" → "AB" */
function getMonogram(code: string) {
  const parts = code.split("-");
  return parts.length > 1 ? parts[1].substring(0, 2).toUpperCase() : code.substring(0, 2).toUpperCase();
}

export default function Navbar({
  profiles,
  selectedProfileId,
  onSelectProfile,
  onSearch,
  notifCount = 0,
}: NavbarProps) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const seekerSelectId = useId();

  const selectedProfile = profiles.find((p) => p.id === selectedProfileId);
  const monogram = selectedProfile ? getMonogram(selectedProfile.seeker_code) : "??";

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    onSearch?.(e.target.value);
  };

  return (
    <header className="site-header" role="banner">
      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:bg-white focus:text-[var(--color-primary)] focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      <div className="header-inner">
        {/* Logo */}
        <div className="logo-lockup" aria-label="Vows & Venues home">
          {/* Wax-seal logo mark */}
          <div className="seal w-9 h-9" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M10 2 L12.5 7 L18 8 L14 12 L15 18 L10 15.5 L5 18 L6 12 L2 8 L7.5 7 Z"
                fill="rgba(255,255,255,0.92)"
                stroke="rgba(255,255,255,0.3)"
                strokeWidth="0.5"
              />
            </svg>
          </div>
          <div>
            <div className="logo-wordmark">
              Vows <span style={{ color: "var(--brand-gold-deep)" }}>&amp;</span> Venues
            </div>
            <div className="logo-tagline">Anonymous Matchmaking</div>
          </div>
        </div>

        {/* Search */}
        <div className="header-search">
          <Search
            className="header-search-icon w-4 h-4"
            aria-hidden="true"
          />
          <label htmlFor={searchId} className="sr-only">
            Search seekers
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={handleSearchChange}
            placeholder="Search seekers, locations…"
            autoComplete="off"
          />
        </div>

        {/* Right actions */}
        <div className="header-actions">
          {/* Notification bell */}
          <button
            className="icon-btn"
            aria-label={`${notifCount} notifications`}
            title="Notifications"
          >
            <Bell className="w-[17px] h-[17px]" />
            {notifCount > 0 && <span className="notif-dot" aria-hidden="true" />}
          </button>

          {/* Theme toggle */}
          <ThemeToggle compact />

          {/* Active seeker profile chip */}
          <div
            className="profile-chip"
            role="group"
            aria-label="Active seeker"
          >
            <div className="chip-avatar" aria-hidden="true">
              {monogram}
            </div>
            <label htmlFor={seekerSelectId} className="sr-only">
              Switch active seeker
            </label>
            <div style={{ position: "relative", minWidth: 0 }}>
              <select
                id={seekerSelectId}
                value={selectedProfileId}
                onChange={(e) => onSelectProfile(e.target.value)}
                disabled={profiles.length === 0}
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  appearance: "none",
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "var(--color-primary)",
                  cursor: "pointer",
                  paddingRight: "20px",
                  maxWidth: "200px",
                }}
                aria-label="Select active seeker"
              >
                {profiles.length === 0 ? (
                  <option value="">Loading…</option>
                ) : (
                  profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.seeker_code} · {p.gender}, {p.location}
                    </option>
                  ))
                )}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 pointer-events-none"
                aria-hidden="true"
                style={{
                  position: "absolute",
                  right: 0,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--color-primary)",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}