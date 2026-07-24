"use client";

import type { ElementType } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Lock,
  Eye,
  User,
  UserCog,
  Globe,
  LifeBuoy,
  Star,
  ChevronRight,
} from "lucide-react";

import SettingsBackgroundDecor from "./SettingsBackgroundDecor";

interface Row {
  icon: ElementType;
  label: string;
  desc: string;
  href: string;
}

interface Group {
  title: string;
  rows: Row[];
}

const groups: Group[] = [
  {
    title: "Your Account",
    rows: [
      { icon: User, label: "Profile", desc: "Your public profile details.", href: "/proposal_consent/marriage_seeker/profile" },
      { icon: UserCog, label: "Account Management", desc: "Contact info, deactivate or delete account.", href: "/proposal_consent/marriage_seeker/settings/account" },
      { icon: Lock, label: "Privacy & Security", desc: "Password, 2FA, and account access.", href: "/proposal_consent/marriage_seeker/settings/privacy" },
    ],
  },
  {
    title: "Your Settings",
    rows: [
      { icon: Bell, label: "Notifications", desc: "Manage email and in-app alerts.", href: "/proposal_consent/marriage_seeker/settings/notifications" },
      { icon: Eye, label: "Profile Visibility", desc: "Control who can see your profile.", href: "/proposal_consent/marriage_seeker/settings/visibility" },
      { icon: Globe, label: "App Preferences", desc: "Language and theme.", href: "/proposal_consent/marriage_seeker/settings/preferences" },
      { icon: LifeBuoy, label: "Help & Support", desc: "FAQs, contact us, and legal documents.", href: "/proposal_consent/marriage_seeker/settings/support" },
      { icon: Star, label: "Share Your Story", desc: "Leave a review — approved ones appear on our homepage.", href: "/proposal_consent/marriage_seeker/settings/testimonial" },
    ],
  },
];

function SettingsRow({ icon: Icon, label, desc, href }: Row) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 px-5 py-4 hover:bg-white/40 transition-colors group"
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105"
        style={{ background: "var(--gold-soft)" }}
      >
        <Icon className="w-5 h-5" style={{ color: "var(--gold)" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-lg" style={{ color: "var(--text-primary)" }}>{label}</p>
        <p className="text-base truncate" style={{ color: "var(--text-faint)" }}>{desc}</p>
      </div>
      <ChevronRight className="w-5 h-5 flex-shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: "var(--text-faint)" }} />
    </Link>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex justify-center w-full">
      <div className="relative w-full max-w-2xl">
        <div
          className="relative overflow-hidden rounded-[28px] mb-8 px-6 py-12 flex flex-col items-center text-center gap-3 shadow-xl"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, rgba(198,161,91,0.28) 0%, transparent 45%)," +
              "radial-gradient(circle at 82% 15%, rgba(101,29,50,0.18) 0%, transparent 42%)," +
              "radial-gradient(circle at 50% 90%, rgba(198,161,91,0.2) 0%, transparent 50%)," +
              "linear-gradient(150deg, #FEFDFB 0%, #F4F1EA 45%, #EFE4D2 100%)",
          }}
        >
          <div className="absolute inset-0 backdrop-blur-[2px]" />
          <SettingsBackgroundDecor />

          <Link
            href="/proposal_consent/marriage_seeker"
            aria-label="Back to dashboard"
            className="group fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full shadow-lg transition-all duration-200 hover:pl-1 hover:pr-3.5 hover:shadow-xl"
            style={{ background: "var(--gold-soft)", border: "1px solid var(--gold)" }}
          >
            <span className="w-5 h-5 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:-translate-x-0.5" style={{ background: "var(--gold)" }}>
              <ArrowLeft className="w-3 h-3 text-white" strokeWidth={2.5} />
            </span>
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "var(--gold)" }}>Back</span>
          </Link>

          <h2 className="relative text-4xl font-black" style={{ color: "var(--text-primary)" }}>Account Settings</h2>
          <p className="relative text-lg max-w-md" style={{ color: "var(--text-muted)" }}>
            Everything about your account, your wedding, and how Vows &amp; Venues works for you.
          </p>
        </div>

        <div className="relative rounded-[28px] border border-white/10 overflow-hidden shadow-xl" style={{ background: "var(--bg-card)" }}>
          {groups.map((group, i) => (
            <div key={group.title} className={i > 0 ? "border-t border-white/10" : ""}>
              <p className="px-5 pt-5 pb-2 text-sm font-black uppercase tracking-widest" style={{ color: "var(--gold)" }}>
                {group.title}
              </p>
              <div className="divide-y divide-white/5">
                {group.rows.map((row) => (
                  <SettingsRow key={row.label} {...row} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
