import React from "react";
import DashboardShell from "../DashboardShell";

export const metadata = {
  title: "Marriage Seeker Dashboard",
};

export default function MarriageSeekerLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
