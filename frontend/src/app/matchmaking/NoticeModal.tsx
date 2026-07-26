"use client";

import React from "react";

export interface NoticeState {
  variant: "success" | "error" | "confirm";
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
}

interface NoticeModalProps {
  notice: NoticeState | null;
  onClose: () => void;
}

// Replaces native alert()/confirm() dialogs across the matchmaking trial
// pages with something that matches the app's burgundy/gold design system
// instead of the browser's default OS popup.
export default function NoticeModal({ notice, onClose }: NoticeModalProps) {
  if (!notice) return null;
  const { variant, title, message, confirmLabel, cancelLabel = "Cancel", onConfirm } = notice;
  const icon = variant === "error" ? "⚠️" : variant === "confirm" ? "💌" : "✅";

  return (
    <div className="fixed inset-0 bg-[#2E2B2B]/60 backdrop-blur-sm flex justify-center items-center p-4 z-[80]">
      <div
        className="max-w-sm w-full p-6 rounded-2xl border shadow-[0_25px_60px_rgba(101,29,50,0.25)]"
        style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0"
            style={{ background: variant === "error" ? "rgba(220,38,38,0.1)" : "rgba(198,161,91,0.15)" }}
          >
            {icon}
          </div>
          <h3 className="font-cormorant text-xl font-light" style={{ color: "#4E1626" }}>{title}</h3>
        </div>
        <p className="text-xs mb-6 whitespace-pre-line leading-relaxed" style={{ color: "#5C554D" }}>{message}</p>
        <div className={variant === "confirm" ? "grid grid-cols-2 gap-2" : ""}>
          {variant === "confirm" && (
            <button
              onClick={onClose}
              className="vv-btn-outline"
              style={{ width: "100%" }}
            >
              {cancelLabel}
            </button>
          )}
          <button
            onClick={() => { onConfirm?.(); onClose(); }}
            className="btn-gold"
          >
            {confirmLabel || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
}
