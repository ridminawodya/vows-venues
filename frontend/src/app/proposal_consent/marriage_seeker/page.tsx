"use client";

import React, { useEffect, useState } from "react";
import { Heart, Users, Send } from "lucide-react";

import DashboardShell from "../DashboardShell";
import UserDashboardBanner from "../UserDashboardBanner";
import FamilyAccessPanel from "../FamilyAccessPanel";
import ProfileRequestsPanel from "../ProfileRequestsPanel";
import { useMatchInterface } from "../hooks/useMatchInterface";
import { getActiveDemoEmail, subscribeToRequestChanges, getIncomingRequests } from "../profileRequestStore";
import apiInstance from "@/lib/api";

interface LoggedInUser {
  fullName: string;
  profileCompletion: number;
  proposalsReceived: number;
  newMatches: number;
  isVerified: boolean;
}

type ActiveTab = "matches" | "family" | "requests";

export default function DashboardPage() {
  const { renderMatchInterface, matchModals } = useMatchInterface();
  const [activeTab, setActiveTab] = useState<ActiveTab>("matches");
  const [activeEmail, setActiveEmail] = useState(getActiveDemoEmail());
  const [pendingCount, setPendingCount] = useState(0);

  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser>({
    fullName: "",
    profileCompletion: 0,
    proposalsReceived: 0,
    newMatches: 0,
    isVerified: false,
  });

  useEffect(() => {
    async function fetchLoggedInUser() {
      try {
        const meRes = await apiInstance.get("/auth/me/");
        const me = meRes.data;
        setLoggedInUser({
          fullName: me.full_name || me.name || me.username || "User",
          profileCompletion: me.profile_completion ?? 72,
          proposalsReceived: me.proposals_received ?? 3,
          newMatches: me.new_matches ?? 5,
          isVerified: me.is_kyc_verified ?? false,
        });
      } catch (error) {
        console.warn("Profile auth check failed, mapping demo context state.", error);
        setLoggedInUser({
          fullName: "Oshi Perera",
          profileCompletion: 72,
          proposalsReceived: 3,
          newMatches: 5,
          isVerified: false,
        });
      }
    }
    fetchLoggedInUser();
  }, []);

  useEffect(() => {
    const refreshPending = () => {
      const email = getActiveDemoEmail();
      setActiveEmail(email);
      setPendingCount(getIncomingRequests(email).filter((r) => r.status === "pending").length);
    };
    refreshPending();
    return subscribeToRequestChanges(refreshPending);
  }, []);

  const tabs: { key: ActiveTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: "matches", label: "Find Your Match", icon: Heart },
    { key: "requests", label: "Profile Requests", icon: Send, badge: pendingCount },
    { key: "family", label: "Family Access", icon: Users },
  ];

  return (
    <DashboardShell>
      <UserDashboardBanner
        userName={loggedInUser.fullName}
        profileCompletion={loggedInUser.profileCompletion}
        proposalsReceived={loggedInUser.proposalsReceived}
        newMatches={loggedInUser.newMatches}
        isVerified={loggedInUser.isVerified}
      />

      <div className="flex items-center gap-2 bg-white border border-zinc-200/80 rounded-2xl p-1.5 shadow-sm w-fit">
        {tabs.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
              activeTab === key
                ? "bg-[#6B21A8] text-white shadow-md"
                : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {!!badge && (
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  activeTab === key ? "bg-[#D4AF37] text-[#6B21A8]" : "bg-rose-500 text-white"
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === "matches" && (
        <>
          {renderMatchInterface()}
          {matchModals}
        </>
      )}

      {activeTab === "requests" && <ProfileRequestsPanel />}

      {activeTab === "family" && <FamilyAccessPanel ownerEmail={activeEmail} />}
    </DashboardShell>
  );
}
