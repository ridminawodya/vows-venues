"use client";
import React, { useEffect, useState } from "react";
import {
  Users, Heart, Sparkles, Clock,
  Search, TrendingUp, MapPin, RefreshCw,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

/* ──────────────────────────────────────────── StatCard */
function StatCard({
  icon,
  label,
  value,
  sub,
  colorVar,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: string;
  colorVar: string;
}) {
  return (
    <div className="stat-card" style={{ cursor: "default" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className="font-sans text-[11px] font-bold uppercase tracking-wider truncate"
            style={{ color: "var(--color-text-muted)" }}
          >
            {label}
          </p>
          <p
            className="font-serif text-3xl font-bold mt-2"
            style={{ color: `var(${colorVar})` }}
          >
            {value}
          </p>
          {sub && (
            <p className="font-sans text-xs text-[var(--color-text-muted)] mt-1">{sub}</p>
          )}
        </div>
        <div
          className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center flex-shrink-0"
          style={{
            background: `color-mix(in srgb, var(${colorVar}) 12%, transparent)`,
          }}
          aria-hidden="true"
        >
          <span style={{ color: `var(${colorVar})` }}>{icon}</span>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────── Score bar color */
function barColor(score: number) {
  return score >= 80
    ? "var(--color-success)"
    : score >= 60
    ? "var(--brand-gold-deep)"
    : "var(--color-danger)";
}

/* ──────────────────────────────────────────── Main */
export default function AdminDashboard() {
  const [profiles,     setProfiles]    = useState<any[]>([]);
  const [searchTerm,   setSearchTerm]  = useState("");
  const [filterGender, setFilterGender]= useState("All");
  const [loading,      setLoading]     = useState(true);
  const [lastUpdated,  setLastUpdated] = useState<Date | null>(null);
  const [refreshing,   setRefreshing]  = useState(false);

  const loadProfiles = async () => {
    setRefreshing(true);
    try {
      const res  = await fetch(`${API_BASE}/profiles/`);
      const data = await res.json();
      setProfiles(Array.isArray(data) ? data : []);
      setLastUpdated(new Date());
    } catch {
      setProfiles([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadProfiles(); }, []);

  const horoscopeEnabled = profiles.filter((p) => p.horoscope_details?.is_enabled).length;

  const filtered = profiles.filter((p) => {
    const term = searchTerm.toLowerCase();
    const matchSearch =
      p.seeker_code?.toLowerCase().includes(term) ||
      p.profession?.toLowerCase().includes(term)  ||
      p.location?.toLowerCase().includes(term);
    const matchGender = filterGender === "All" || p.gender === filterGender;
    return matchSearch && matchGender;
  });

  // Illustrative bar data
  const scoreBars = [65, 80, 55, 90, 72, 85, 60, 78, 92, 68];

  return (
    <div className="space-y-8 fade-in-up">

      {/* ── Admin Hero ── */}
      <div
        className="relative overflow-hidden rounded-[var(--radius-xl)] text-white p-7 sm:p-9 shadow-lg"
        style={{ background: "linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-deep))" }}
      >
        <div className="absolute inset-0 ornament opacity-[0.06] pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold">Admin Dashboard</h2>
            <p className="font-sans text-sm mt-1" style={{ color: "rgba(255,255,255,0.62)" }}>
              Platform analytics &amp; seeker management
            </p>
          </div>
          <div className="flex gap-3 flex-wrap items-center">
            <span className="badge badge-gold">{loading ? "Loading…" : "Live Data"}</span>
            <span
              className="font-sans text-xs flex items-center gap-1.5"
              style={{ color: "rgba(255,255,255,0.52)" }}
            >
              <Clock className="w-3 h-3" aria-hidden="true" />
              {lastUpdated
                ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                : "Awaiting data…"}
            </span>
            <button
              onClick={loadProfiles}
              disabled={refreshing}
              className="icon-btn !w-8 !h-8 !rounded-lg"
              style={{
                background: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.22)",
                color: "#fff",
              }}
              aria-label="Refresh dashboard data"
            >
              <RefreshCw
                className="w-3.5 h-3.5"
                style={{ animation: refreshing ? "spin 0.8s linear infinite" : "none" }}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-6 h-6" />}
          label="Total Seekers"
          value={loading ? "…" : profiles.length}
          sub="All registered profiles"
          colorVar="--brand-burgundy"
        />
        <StatCard
          icon={<Heart className="w-6 h-6" />}
          label="Possible Pairs"
          value={loading ? "…" : Math.floor(profiles.length * (profiles.length - 1) / 2)}
          sub="Total computable pairs"
          colorVar="--brand-gold-deep"
        />
        <StatCard
          icon={<Sparkles className="w-6 h-6" />}
          label="Horoscope Enabled"
          value={loading ? "…" : horoscopeEnabled}
          sub={
            profiles.length > 0
              ? `${Math.round((horoscopeEnabled / profiles.length) * 100)}% adoption`
              : "0% adoption"
          }
          colorVar="--color-success"
        />
        <StatCard
          icon={<Clock className="w-6 h-6" />}
          label="Pending Reviews"
          value={loading ? "…" : "—"}
          sub="No review queue connected"
          colorVar="--brand-burgundy-deep"
        />
      </div>

      {/* ── Compatibility Chart ── */}
      <div className="luxury-card p-6">
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
            <h3 className="font-serif font-semibold text-lg text-[var(--color-primary)]">
              Compatibility Score Distribution
            </h3>
          </div>
          <span className="badge badge-neutral">Sample data — illustrative only</span>
        </div>
        <p className="text-xs text-[var(--color-text-muted)] mb-6">
          Connect a <code>/api/matches/scores</code> endpoint to show real recent-match data here.
        </p>

        {/* Bar chart */}
        <div
          className="flex items-end gap-2 h-32"
          role="img"
          aria-label="Sample compatibility score distribution bar chart"
        >
          {scoreBars.map((h, i) => (
            <div
              key={i}
              className="flex-1 flex flex-col items-center gap-1.5 group cursor-default"
              title={`Match #${i + 1}: ${h}%`}
            >
              <div className="w-full relative">
                <div
                  className="w-full rounded-t-[var(--radius-sm)] transition-opacity group-hover:opacity-80"
                  style={{
                    height: `${h * 0.9}px`,
                    background: barColor(h),
                    minHeight: 4,
                  }}
                />
                {/* Tooltip */}
                <div
                  className="absolute -top-7 left-1/2 -translate-x-1/2 text-white text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap pointer-events-none"
                  style={{ background: "var(--color-text)" }}
                  aria-hidden="true"
                >
                  {h}%
                </div>
              </div>
              <span
                className="text-[9px] font-sans"
                style={{ color: "var(--color-text-light)" }}
                aria-hidden="true"
              >
                #{i + 1}
              </span>
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex justify-center gap-6 mt-4 flex-wrap" role="list" aria-label="Chart legend">
          {[
            { color: "var(--color-success)",   label: "Excellent 80+" },
            { color: "var(--brand-gold-deep)", label: "Good 60–79" },
            { color: "var(--color-danger)",    label: "Low <60" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5" role="listitem">
              <div
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ background: item.color }}
                aria-hidden="true"
              />
              <span className="font-sans text-xs text-[var(--color-text-muted)]">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Search & Filter ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
            style={{ color: "var(--color-text-light)" }}
            aria-hidden="true"
          />
          <label htmlFor="admin-search" className="sr-only">Search seekers</label>
          <input
            id="admin-search"
            type="search"
            placeholder="Search by code, profession, or location…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="premium-input !pl-11"
          />
        </div>
        <div className="w-full sm:w-48">
          <label htmlFor="admin-gender-filter" className="sr-only">Filter by gender</label>
          <select
            id="admin-gender-filter"
            value={filterGender}
            onChange={(e) => setFilterGender(e.target.value)}
            className="premium-select"
          >
            <option value="All">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
      </div>

      {/* ── Seekers Table ── */}
      <div className="luxury-card overflow-hidden">
        <div
          className="p-5 flex items-center justify-between flex-wrap gap-2"
          style={{ borderBottom: "1px solid var(--color-border-solid)" }}
        >
          <h3 className="font-serif font-semibold text-lg text-[var(--color-primary)]">
            Seeker Registry
          </h3>
          <span className="font-sans text-xs text-[var(--color-text-muted)]">
            {filtered.length} record{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm font-sans" aria-label="Seeker registry">
            <thead>
              <tr style={{ background: "var(--color-background-alt)", borderBottom: "1px solid var(--color-border-solid)" }}>
                {["Seeker Code", "Gender", "Age", "Religion", "Location", "Horoscope", "Status"].map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="field-label text-left p-4 whitespace-nowrap"
                    style={{ marginBottom: 0 }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody style={{ borderColor: "var(--color-border-solid)" }}>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div
                      className="w-8 h-8 spinner mx-auto mb-3"
                      role="status"
                      aria-label="Loading registry"
                    />
                    <span className="text-[var(--color-text-muted)] text-sm">Loading registry…</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[var(--color-text-muted)] text-sm">
                    No seekers match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((p, idx) => (
                  <tr
                    key={p.id}
                    className="transition-colors"
                    style={{
                      borderTop: "1px solid var(--color-border-solid)",
                      animationDelay: `${idx * 40}ms`,
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--color-background-alt)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                  >
                    {/* Code */}
                    <td className="p-4">
                      <div className="flex items-center gap-2.5">
                        <div className="seal w-8 h-8 text-[10px] font-bold font-serif" aria-hidden="true">
                          {p.seeker_code?.split("-")[1]?.substring(0, 2)}
                        </div>
                        <span className="font-bold text-xs text-[var(--color-primary)]">
                          {p.seeker_code}
                        </span>
                      </div>
                    </td>
                    {/* Gender */}
                    <td className="p-4">
                      <span
                        className="badge"
                        style={{
                          background: p.gender === "Male"
                            ? "color-mix(in srgb, var(--brand-burgundy) 10%, transparent)"
                            : "color-mix(in srgb, var(--brand-gold) 16%, transparent)",
                          color: p.gender === "Male"
                            ? "var(--color-primary)"
                            : "var(--color-secondary-dark)",
                          border: "1px solid",
                          borderColor: p.gender === "Male"
                            ? "rgba(128,0,32,0.18)"
                            : "rgba(197,160,89,0.28)",
                        }}
                      >
                        {p.gender}
                      </span>
                    </td>
                    {/* Age */}
                    <td className="p-4 font-semibold text-[var(--color-text)]">{p.age}</td>
                    {/* Religion */}
                    <td className="p-4 text-[var(--color-text-muted)] text-xs">{p.religion}</td>
                    {/* Location */}
                    <td className="p-4 text-[var(--color-text-muted)] text-xs">
                      <span className="flex items-center gap-1">
                        <MapPin
                          className="w-3 h-3 flex-shrink-0"
                          style={{ color: "var(--color-secondary-dark)" }}
                          aria-hidden="true"
                        />
                        {p.location}
                      </span>
                    </td>
                    {/* Horoscope */}
                    <td className="p-4">
                      {p.horoscope_details?.is_enabled ? (
                        <span className="badge badge-success flex items-center gap-1 w-fit">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" /> Enabled
                        </span>
                      ) : (
                        <span className="badge badge-neutral w-fit">Disabled</span>
                      )}
                    </td>
                    {/* Status */}
                    <td className="p-4">
                      {p.is_active ? (
                        <span
                          className="flex items-center gap-1.5 text-xs font-bold"
                          style={{ color: "var(--color-success)" }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: "var(--color-success)" }}
                            aria-hidden="true"
                          />
                          Active
                        </span>
                      ) : (
                        <span
                          className="text-xs font-bold"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Inactive
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}