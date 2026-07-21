"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import api from "@/lib/api";

export type ServiceMode = "matchmaking" | "wedding_only" | null;

export interface NotificationItem {
  id: string;
  type: "proposal" | "consent" | "alert" | "message";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

// ── Backend notifications_app wiring ─────────────────────────────────
// Real notifications (new message, mutual match, etc.) come from
// GET /user-notifications/ — this replaces the previous hardcoded mock
// list. Local, ephemeral notices raised via triggerNotification() (e.g.
// "Interest Sent") are tagged with a "local-" id prefix and preserved
// across polls since the backend has no record of them.
interface RawNotification {
  id: string;
  notification_type: "like" | "message" | "match" | "system" | "approval";
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

const NOTIF_TYPE_MAP: Record<RawNotification["notification_type"], NotificationItem["type"]> = {
  like: "proposal",
  match: "consent",
  message: "message",
  approval: "alert",
  system: "alert",
};

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString();
}

function mapNotification(raw: RawNotification): NotificationItem {
  return {
    id: raw.id,
    type: NOTIF_TYPE_MAP[raw.notification_type] ?? "alert",
    title: raw.title,
    message: raw.body,
    timestamp: formatRelativeTime(raw.created_at),
    read: raw.is_read,
  };
}

const NOTIF_POLL_MS = 20000;

export interface DialogConfig {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  confirmLabel: string;
}

interface AppStateContextValue {
  notifications: NotificationItem[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  unreadCount: number;
  triggerNotification: (
    title: string,
    message: string,
    type?: "proposal" | "consent" | "alert" | "message"
  ) => void;
  markAllAsRead: () => void;
  markNotificationRead: (id: string) => void;
  dialog: DialogConfig;
  setDialog: React.Dispatch<React.SetStateAction<DialogConfig>>;
  closeDialog: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  serviceMode: ServiceMode;
  chooseServiceMode: (mode: Exclude<ServiceMode, null>) => void;
  resetServiceMode: () => void;
  isServiceModeReady: boolean;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !localStorage.getItem("access_token")) return;

    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get("/user-notifications/");
        if (cancelled) return;
        const fetched = (res.data.notifications as RawNotification[]).map(mapNotification);
        setNotifications((prev) => {
          const localOnly = prev.filter((n) => n.id.startsWith("local-"));
          return [...localOnly, ...fetched];
        });
      } catch (err) {
        console.error("Failed to load notifications", err);
      }
    };

    load();
    const iv = setInterval(load, NOTIF_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, []);

  // Service-mode picker is disabled. Every seeker is hardcoded to
  // "wedding_only" — no localStorage lookup, no /auth/me/ call, no
  // override. This is intentionally NOT read from anywhere else so a
  // stale localStorage flag or an old backend value from before this
  // change can no longer flip it back to "matchmaking".
  const [serviceMode] = useState<ServiceMode>("wedding_only");
  const isServiceModeReady = true;

  // Kept so callers (e.g. ServiceModeGate, settings pages) that still
  // reference these don't break — they're just no-ops now since the mode
  // is fixed.
  const chooseServiceMode = (_mode: Exclude<ServiceMode, null>) => {};
  const resetServiceMode = () => {};

  const [dialog, setDialog] = useState<DialogConfig>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    confirmLabel: "",
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const triggerNotification = (
    title: string,
    message: string,
    type: "proposal" | "consent" | "alert" | "message" = "alert"
  ) => {
    setNotifications((prev) => [
      { id: `local-${Date.now()}`, type, title, message, timestamp: "Just now", read: false },
      ...prev,
    ]);
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (typeof window !== "undefined" && localStorage.getItem("access_token")) {
      api.post("/user-notifications/read-all/").catch((err) => {
        console.error("Failed to mark all notifications as read", err);
      });
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (id.startsWith("local-")) return;
    api.post(`/user-notifications/${id}/read/`).catch((err) => {
      console.error("Failed to mark notification as read", err);
    });
  };

  const closeDialog = () => setDialog((prev) => ({ ...prev, isOpen: false }));

  return (
    <AppStateContext.Provider
      value={{
        notifications,
        setNotifications,
        unreadCount,
        triggerNotification,
        markAllAsRead,
        markNotificationRead,
        dialog,
        setDialog,
        closeDialog,
        isSidebarOpen,
        setIsSidebarOpen,
        serviceMode,
        chooseServiceMode,
        resetServiceMode,
        isServiceModeReady,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return ctx;
}