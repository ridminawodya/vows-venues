"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export type ServiceMode = "matchmaking" | "wedding_only" | null;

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