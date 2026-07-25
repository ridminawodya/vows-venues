"use client";

import KycGate from "@/components/KycGate";

export default function VendorDashboardLayout({ children }: { children: React.ReactNode }) {
  return <KycGate>{children}</KycGate>;
}
