"use client";

import React from "react";
import { ShieldAlert } from "lucide-react";
import { useAppState } from "./AppStateContext";

/**
 * Renders the shared confirm-dialog state from AppStateContext (dialog /
 * setDialog / closeDialog). Previously only mounted inside DashboardShell,
 * which meant any page using a different shell (e.g. CoupleRoomShell) could
 * call setDialog(...) and have it silently do nothing — the state was set
 * but nothing ever rendered it. Mount this once in any shell that uses
 * useAppState()'s dialog.
 */
export default function ConfirmDialog() {
  const { dialog, closeDialog } = useAppState();

  if (!dialog.isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#220a1b]/55 backdrop-blur-[6px] flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
      <div className="w-full max-w-sm p-6 border shadow-2xl rounded-2xl border-white/20" style={{ background: "var(--bg-alert-grad)" }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: "var(--gold-soft)" }}>
            <ShieldAlert className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h4 className="text-sm font-black tracking-wider uppercase" style={{ color: "var(--text-primary)" }}>{dialog.title}</h4>
        </div>
        <p className="mb-6 text-sm font-medium leading-relaxed" style={{ color: "var(--text-muted)" }}>{dialog.message}</p>
        <div className="flex gap-2">
          <button
            onClick={closeDialog}
            className="flex-1 px-4 py-2.5 text-sm font-bold border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            Cancel
          </button>
          <button
            onClick={dialog.onConfirm}
            className="flex-1 px-4 py-2.5 text-sm font-bold rounded-xl shadow hover:opacity-90 transition-colors"
            style={{ background: "var(--purple)", color: "white" }}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
