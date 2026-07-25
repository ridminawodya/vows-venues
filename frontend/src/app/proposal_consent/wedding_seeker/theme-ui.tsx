"use client";

/**
 * Vows & Venues themed UI kit for the Wedding Seeker dashboard.
 * Mirrors the palette used in the Marriage Seeker dashboard (DashboardShell):
 *   Purple   #a93c49
 *   Maroon   #3b1012 / #a93c49
 *   Gold     #eaa488
 *   Cream bg #feeec5
 *
 * Drop-in replacement for "@/components/ui" — same component names & props,
 * so existing pages only need their import path updated.
 */

import React from "react";

const PURPLE = "#a93c49";
const MAROON = "#3b1012";
const GOLD = "#eaa488";

/* ─────────────────────────── Badge ─────────────────────────── */

type BadgeColor = "success" | "warning" | "danger" | "info" | "neutral" | "gold";

const badgeStyles: Record<BadgeColor, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-violet-50 text-[#a93c49] border-violet-200",
  neutral: "bg-zinc-100 text-zinc-600 border-zinc-200",
  gold: "bg-[#eaa488]/15 text-[#a93c49] border-[#eaa488]/40",
};

export function Badge({
  color = "neutral",
  children,
}: {
  color?: BadgeColor;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border ${badgeStyles[color]}`}
    >
      {children}
    </span>
  );
}

/* ─────────────────────────── Card ─────────────────────────── */

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white border border-[#a93c49]/10 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow ${className}`}
    >
      {children}
    </div>
  );
}

/* ─────────────────────────── Button ─────────────────────────── */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger-outline";
type ButtonSize = "sm" | "md";

export function Button({
  children,
  variant = "primary",
  size = "md",
  icon,
  disabled,
  loading,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const base =
    "inline-flex items-center gap-2 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed";
  const sizeCls = size === "sm" ? "px-3.5 py-2 text-xs" : "px-5 py-2.5 text-sm";
  const variantCls: Record<ButtonVariant, string> = {
    primary:
      "bg-gradient-to-r from-[#a93c49] to-[#a93c49] text-white shadow-md hover:shadow-lg hover:shadow-[#a93c49]/25",
    secondary:
      "bg-white text-[#a93c49] border border-[#a93c49]/30 hover:bg-[#a93c49]/5",
    ghost: "bg-transparent text-[#a93c49] hover:bg-[#a93c49]/5",
    "danger-outline": "bg-white text-rose-600 border border-rose-300 hover:bg-rose-50",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`${base} ${sizeCls} ${variantCls[variant]} ${className}`}
    >
      {loading && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {!loading && icon}
      {children}
    </button>
  );
}

/* ─────────────────────────── Divider ─────────────────────────── */

export function Divider({ className = "" }: { className?: string }) {
  return <div className={`border-t border-zinc-100 ${className}`} />;
}

/* ─────────────────────────── TimerBar ─────────────────────────── */

export function TimerBar({
  pct,
  color = "warning",
}: {
  pct: number;
  color?: "warning" | "danger";
}) {
  const fill = color === "danger" ? "bg-rose-500" : "bg-[#eaa488]";
  return (
    <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden mt-2">
      <div
        className={`h-full ${fill} rounded-full transition-all`}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}

/* ─────────────────────────── StepBar ─────────────────────────── */

export function StepBar({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <div className="flex items-center w-full my-4">
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black border-2 ${
                  done
                    ? "bg-[#a93c49] border-[#a93c49] text-white"
                    : active
                    ? "bg-white border-[#eaa488] text-[#a93c49] shadow-[0_0_0_4px_rgba(234,164,136,0.15)]"
                    : "bg-white border-zinc-200 text-zinc-300"
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${
                  done || active ? "text-[#a93c49]" : "text-zinc-300"
                }`}
              >
                {step}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`flex-1 h-[2px] mx-2 mb-4 rounded-full ${
                  i < current ? "bg-[#a93c49]" : "bg-zinc-200"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ─────────────────────────── PriceRow ─────────────────────────── */

export function PriceRow({
  label,
  value,
  bold,
  muted,
}: {
  label: string;
  value: string;
  bold?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span
        className={`text-sm ${
          muted ? "text-zinc-400" : bold ? "text-zinc-900 font-black" : "text-zinc-500 font-medium"
        }`}
      >
        {label}
      </span>
      <span
        className={`text-sm ${
          bold ? "text-[#a93c49] font-black text-base" : muted ? "text-zinc-400 font-medium" : "text-zinc-700 font-bold"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

/* ─────────────────────────── Alert ─────────────────────────── */

type AlertType = "success" | "danger" | "warning" | "info";

const alertStyles: Record<AlertType, string> = {
  success: "bg-emerald-50 border-emerald-200 text-emerald-800",
  danger: "bg-rose-50 border-rose-200 text-rose-800",
  warning: "bg-amber-50 border-amber-200 text-amber-800",
  info: "bg-violet-50 border-violet-200 text-[#3b1012]",
};

export function Alert({
  type = "info",
  title,
  message,
  action,
}: {
  type?: AlertType;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${alertStyles[type]}`}>
      <div>
        <p className="font-black text-[13px]">{title}</p>
        <p className="text-[13px] opacity-80 mt-0.5">{message}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export const themeColors = { PURPLE, MAROON, GOLD };
