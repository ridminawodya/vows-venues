"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import apiInstance from "@/lib/api";

export type ServiceMode = "matchmaking" | "wedding_only" | null;

const SERVICE_MODE_KEY = "vv_service_mode";

export interface NotificationItem {
  id: string;
  type: "proposal" | "consent" | "alert";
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
  triggerNotification: (
    title: string,
    message: string,
    type?: "proposal" | "consent" | "alert"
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

const initialNotifications: NotificationItem[] = [
  {
    id: "n1",
    type: "proposal",
    title: "New Match Proposal",
    message: "Aditya Sharma sent a profile review request.",
    timestamp: "10 mins ago",
    read: false,
  },
  {
    id: "n2",
    type: "consent",
    title: "Mutual Consent Reached",
    message: "You and Priya S. have both consented to reveal identities.",
    timestamp: "1 hour ago",
    read: false,
  },
  {
    id: "n3",
    type: "alert",
    title: "Profile Verified",
    message: "Your KYC verification has been approved.",
    timestamp: "Yesterday",
    read: true,
  },
];

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Tracks whether the seeker signed in for matchmaking or for wedding
  // planning only. null = not chosen yet (prompt the selection dialog).
  const [serviceMode, setServiceMode] = useState<ServiceMode>(null);
  const [isServiceModeReady, setIsServiceModeReady] = useState(false);

  useEffect(() => {
    async function initServiceMode() {
      if (typeof window === "undefined") return;
      const stored = window.localStorage.getItem(SERVICE_MODE_KEY);
      if (stored === "matchmaking" || stored === "wedding_only") {
        setServiceMode(stored);
      }
      // The server record is authoritative — localStorage is only a fast,
      // per-browser hint and won't survive a new device/session, which
      // previously meant a returning wedding-only user could get
      // mis-treated as matchmaking-mode (or re-prompted) after the local
      // flag was gone even though their account already had a mode set.
      // Skip entirely if there's no token — this provider wraps the whole
      // app (including public pages like /registration/login), and an
      // authenticated call with nothing to authenticate with is a
      // guaranteed, pointless 401.
      const hasToken = !!window.localStorage.getItem("access_token");
      if (!hasToken) {
        setIsServiceModeReady(true);
        return;
      }
      try {
        const me = await apiInstance.get("/auth/me/");
        if (me.data.service_mode === "matchmaking" || me.data.service_mode === "wedding_only") {
          setServiceMode(me.data.service_mode);
          window.localStorage.setItem(SERVICE_MODE_KEY, me.data.service_mode);
        }
      } catch {
        // Not logged in yet, or the call failed — fall back to whatever
        // localStorage/the picker resolves.
      }
      setIsServiceModeReady(true);
    }
    initServiceMode();
  }, []);

  const chooseServiceMode = (mode: Exclude<ServiceMode, null>) => {
    setServiceMode(mode);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SERVICE_MODE_KEY, mode);
    }
    // Persist server-side — this is the authoritative record other pages
    // (and a fresh session/device) read back via /auth/me/ above.
    apiInstance.patch("/auth/service-mode/", { service_mode: mode }).catch(() => {});
  };

  const resetServiceMode = () => {
    setServiceMode(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(SERVICE_MODE_KEY);
    }
  };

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
    type: "proposal" | "consent" | "alert" = "alert"
  ) => {
    setNotifications((prev) => [
      { id: Date.now().toString(), type, title, message, timestamp: "Just now", read: false },
      ...prev,
    ]);
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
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