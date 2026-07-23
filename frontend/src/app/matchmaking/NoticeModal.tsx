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
// pages with something that actually matches the "Elite Heritage
// Matchmaker" pink theme instead of the browser's default OS popup.
export default function NoticeModal({ notice, onClose }: NoticeModalProps) {
  if (!notice) return null;
  const { variant, title, message, confirmLabel, cancelLabel = "Cancel", onConfirm } = notice;
  const icon = variant === "error" ? "⚠️" : variant === "confirm" ? "💌" : "✅";

  return (
    <div className="fixed inset-0 bg-[#2a0e20]/60 backdrop-blur-sm flex justify-center items-center p-4 z-[80]">
      <div
        className="max-w-sm w-full p-6 rounded-2xl border shadow-[0_25px_60px_rgba(230,63,136,0.25)]"
        style={{ background: "var(--mm-panel)", borderColor: "var(--mm-border)" }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0"
            style={{ background: variant === "error" ? "rgba(220,38,38,0.1)" : "rgba(230,63,136,0.12)" }}
          >
            {icon}
          </div>
          <h3 className="font-cormorant text-xl text-[#cc2d71] font-light">{title}</h3>
        </div>
        <p className="text-xs text-[#7f4968] mb-6 whitespace-pre-line leading-relaxed">{message}</p>
        <div className={variant === "confirm" ? "grid grid-cols-2 gap-2" : ""}>
          {variant === "confirm" && (
            <button
              onClick={onClose}
              className="w-full py-2.5 border text-[#7f4968] hover:text-[#cc2d71] text-[10px] tracking-widest uppercase font-semibold rounded-lg transition"
              style={{ borderColor: "var(--mm-border)" }}
            >
              {cancelLabel}
            </button>
          )}
          <button
            onClick={() => { onConfirm?.(); onClose(); }}
            className="w-full py-2.5 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white text-[10px] tracking-widest uppercase font-bold rounded-lg transition"
          >
            {confirmLabel || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
}
