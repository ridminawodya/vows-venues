"use client";
import { CoupleProvider } from "./context/CoupleContext";
import WeddingSeekerShell from "./WeddingSeekerShell";

export default function WeddingSeekerLayout({ children }: { children: React.ReactNode }) {
  return (
    <CoupleProvider>
      <WeddingSeekerShell>{children}</WeddingSeekerShell>
    </CoupleProvider>
  );
}