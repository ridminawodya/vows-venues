"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";

import { notifApi, AppNotification } from "@/lib/api";

export type ServiceMode = "matchmaking" | "wedding_only" | null;

// "proposal" | "consent" | "alert" are legacy local-only kinds used by
// triggerNotification() call sites across the app (optimistic client-side
// toasts, never persisted server-side). The rest mirror
// notifications_app.models.Notification.TYPE_CHOICES — real, DB-backed
// notifications fetched from /api/user-notifications/.
export type NotificationKind =
  | "proposal"
  | "consent"
  | "alert"
  | "like"
  | "message"
  | "match"
  | "system"
  | "approval";

export interface NotificationItem {
  id: string;
  type: NotificationKind;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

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
  notificationsLoading: boolean;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => void;
  triggerNotification: (
    title: string,
    message: string,
    type?: "proposal" | "consent" | "alert" | "message"
  ) => void;
  markAllAsRead: () => void;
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function timeAgo(iso: string): string {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min} min${min === 1 ? "" : "s"} ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}

function fromServer(n: AppNotification): NotificationItem {
  return {
    id: n.id,
    type: n.notification_type,
    title: n.title,
    message: n.body,
    timestamp: timeAgo(n.created_at),
    read: n.is_read,
  };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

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

  // Real, DB-backed notifications (see backend/notifications_app) merged
  // ahead of any still-mounted locally-triggered ones (their ids are never
  // real UUIDs, so there's no collision). Called on mount and again every
  // time the bell is opened, so a single click always shows fresh data.
  // AppStateProvider is mounted at the root layout — on every page, logged
  // in or not — so this skips the call entirely when there's no session
  // token yet, instead of hitting the authenticated endpoint and 401ing.
  const refreshNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !localStorage.getItem("access_token")) {
      setNotificationsLoading(false);
      return;
    }
    setNotificationsLoading(true);
    try {
      const { notifications: serverNotifs } = await notifApi.list();
      const real = serverNotifs.map(fromServer);
      setNotifications((prev) => {
        const localOnly = prev.filter((n) => !UUID_RE.test(n.id));
        return [...localOnly, ...real];
      });
    } catch (err) {
      console.error("Failed to load notifications", err);
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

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

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (UUID_RE.test(id)) {
      notifApi.markRead(id).catch((err) => console.error("Failed to mark notification read", err));
    }
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notifApi.markAllRead().catch((err) => console.error("Failed to mark all notifications read", err));
  };

  const closeDialog = () => setDialog((prev) => ({ ...prev, isOpen: false }));

  return (
    <AppStateContext.Provider
      value={{
        notifications,
        setNotifications,
        unreadCount,
        notificationsLoading,
        refreshNotifications,
        markNotificationRead,
        triggerNotification,
        markAllAsRead,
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
