"use client";
import { CoupleProvider } from "./context/CoupleContext";

export default function WeddingSeekerLayout({ children }: { children: React.ReactNode }) {
  return <CoupleProvider>{children}</CoupleProvider>;
}