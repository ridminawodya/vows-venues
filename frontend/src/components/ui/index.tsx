"use client";
import React from "react";

/* ── Button ── */
type BtnVariant = "primary" | "secondary" | "ghost" | "danger-outline";
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}
export function Button({ variant = "secondary", size = "md", loading, icon, children, className = "", ...rest }: BtnProps) {
  const base = "inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-all duration-120 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-[13px]", md: "px-4 py-2 text-[14px]", lg: "px-6 py-2.5 text-[15px]" };
  const variants: Record<BtnVariant, string> = {
    primary:        "bg-[#8B1A2F] text-white hover:bg-[#6B1224] active:scale-[0.98]",
    secondary:      "bg-white text-[#1C1612] border border-[#D4CEBE] hover:bg-[#F7F4EF] active:scale-[0.98]",
    ghost:          "text-[#4A3F36] hover:bg-[#EDE9E1] active:scale-[0.98]",
    "danger-outline": "border border-[#E24B4A] text-[#991B1B] hover:bg-[#FEE2E2] active:scale-[0.98]",
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* ── Badge ── */
type BadgeColor = "success" | "warning" | "danger" | "info" | "neutral" | "gold";
export function Badge({ color = "neutral", children }: { color?: BadgeColor; children: React.ReactNode }) {
  const styles: Record<BadgeColor, string> = {
    success: "bg-[#D8F0E7] text-[#2D6A4F]",
    warning: "bg-[#FEF3C7] text-[#92400E]",
    danger:  "bg-[#FEE2E2] text-[#991B1B]",
    info:    "bg-[#E6F1FB] text-[#0C447C]",
    neutral: "bg-[#EDE9E1] text-[#4A3F36]",
    gold:    "bg-[#FBF4E0] text-[#B8860B]",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${styles[color]}`}>
      {children}
    </span>
  );
}

/* ── Card ── */
export function Card({ children, className = "", accent }: { children: React.ReactNode; className?: string; accent?: "warning" | "success" | "danger" }) {
  const accents = { warning: "border-l-[3px] border-l-[#E2B94A] rounded-l-none", success: "border-l-[3px] border-l-[#2D6A4F] rounded-l-none", danger: "border-l-[3px] border-l-[#E24B4A] rounded-l-none" };
  return (
    <div className={`bg-white border border-[#E8E2D9] rounded-2xl p-5 ${accent ? accents[accent] : ""} ${className}`}>
      {children}
    </div>
  );
}

/* ── Divider ── */
export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-none border-t border-[#E8E2D9] my-4 ${className}`} style={{ borderTopWidth: "0.5px" }} />;
}

/* ── Field (label + value display) ── */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-1">{label}</p>
      <div className="text-[14px] text-[#1C1612] font-medium">{children}</div>
    </div>
  );
}

/* ── Text Input ── */
export function TextInput({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <div>
      {label && <label className="block text-[12px] text-[#7A6E66] mb-1">{label}</label>}
      <input
        className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] placeholder-[#A89F98] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none transition-all"
        {...props}
      />
    </div>
  );
}

/* ── Textarea ── */
export function TextArea({ label, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div>
      {label && <label className="block text-[12px] text-[#7A6E66] mb-1">{label}</label>}
      <textarea
        className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] placeholder-[#A89F98] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none transition-all resize-y min-h-[80px]"
        {...props}
      />
    </div>
  );
}

/* ── Section Header ── */
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h2 className="font-display text-2xl text-[#1C1612] mb-0.5">{title}</h2>
        {subtitle && <p className="text-[13px] text-[#7A6E66]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 ml-4">{action}</div>}
    </div>
  );
}

/* ── Timer Bar ── */
export function TimerBar({ pct, color = "warning" }: { pct: number; color?: "warning" | "danger" | "success" }) {
  const colors = { warning: "#E2B94A", danger: "#E24B4A", success: "#2D6A4F" };
  return (
    <div className="h-1.5 bg-[#EDE9E1] rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, pct)}%`, background: colors[color] }} />
    </div>
  );
}

/* ── Step Progress ── */
export function StepBar({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex mb-8">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={s} className="flex-1 text-center">
            <div className={`text-[11px] pb-2 border-b-2 transition-all ${done ? "text-[#2D6A4F] border-[#2D6A4F]" : active ? "text-[#8B1A2F] border-[#8B1A2F] font-medium" : "text-[#A89F98] border-[#E8E2D9]"}`}>
              {s}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Price Row ── */
export function PriceRow({ label, value, bold, muted }: { label: string; value: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between items-center py-1.5 ${bold ? "border-t border-[#E8E2D9] mt-1.5 pt-3" : ""}`}>
      <span className={`text-[13px] ${muted ? "text-[#A89F98]" : bold ? "text-[#1C1612] font-medium" : "text-[#7A6E66]"}`}>{label}</span>
      <span className={`text-[13px] ${bold ? "text-[#1C1612] font-medium text-[15px]" : muted ? "text-[#A89F98]" : "text-[#1C1612]"}`}>{value}</span>
    </div>
  );
}

/* ── Toast / Alert ── */
export function Alert({ type, title, message, action }: { type: "success" | "warning" | "danger" | "info"; title: string; message?: string; action?: React.ReactNode }) {
  const styles = {
    success: { bar: "#2D6A4F", bg: "bg-[#D8F0E7]", title: "text-[#2D6A4F]" },
    warning: { bar: "#E2B94A", bg: "bg-[#FEF3C7]", title: "text-[#92400E]" },
    danger:  { bar: "#E24B4A", bg: "bg-[#FEE2E2]", title: "text-[#991B1B]" },
    info:    { bar: "#185FA5", bg: "bg-[#E6F1FB]", title: "text-[#0C447C]" },
  }[type];
  return (
    <div className={`${styles.bg} rounded-xl p-4 border-l-4 flex items-start justify-between gap-4`} style={{ borderLeftColor: styles.bar }}>
      <div>
        <p className={`font-medium text-[13px] ${styles.title}`}>{title}</p>
        {message && <p className="text-[13px] text-[#4A3F36] mt-0.5">{message}</p>}
      </div>
      {action}
    </div>
  );
}
