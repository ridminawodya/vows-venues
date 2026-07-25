import { Engagement } from "./engagementApi";

/** Shared status → {label, colors} so the couple list/detail pages and the
 * vendor list/detail pages never drift into inconsistent status colors. */
export const ENGAGEMENT_STATUS_META: Record<Engagement["status"], { label: string; bg: string; fg: string }> = {
  requested: { label: "Awaiting Offer", bg: "rgba(198,161,91,0.15)", fg: "var(--gold)" },
  offered: { label: "Offer Received", bg: "rgba(198,161,91,0.15)", fg: "var(--gold)" },
  held: { label: "Pencil Booked", bg: "rgba(245,158,11,0.15)", fg: "#f59e0b" },
  in_progress: { label: "In Progress", bg: "rgba(59,130,246,0.15)", fg: "#60a5fa" },
  completed: { label: "Completed", bg: "rgba(34,197,94,0.15)", fg: "#4ade80" },
  cancelled: { label: "Cancelled", bg: "rgba(239,68,68,0.15)", fg: "#f87171" },
  expired: { label: "Hold Expired", bg: "rgba(148,163,184,0.15)", fg: "#94a3b8" },
};

export function daysRemaining(dueDate: string | null): number | null {
  if (!dueDate) return null;
  const ms = new Date(dueDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/** Live countdown for a pencil-booking hold — null once there's nothing to
 * count down (no hold, or it's already lapsed server-side). */
export function holdCountdown(holdExpiresAt: string | null): { hours: number; minutes: number; expired: boolean } | null {
  if (!holdExpiresAt) return null;
  const ms = new Date(holdExpiresAt).getTime() - Date.now();
  if (ms <= 0) return { hours: 0, minutes: 0, expired: true };
  const totalMinutes = Math.floor(ms / 60_000);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60, expired: false };
}
