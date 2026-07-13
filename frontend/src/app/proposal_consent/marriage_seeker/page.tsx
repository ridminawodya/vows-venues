"use client";

import React, { useEffect, useState } from "react";

import DashboardShell from "../DashboardShell";
import UserDashboardBanner from "../UserDashboardBanner";
import ProfileRequestsPanel from "../ProfileRequestsPanel";
import { useMatchInterface } from "../hooks/useMatchInterface";
import { cacheDisplayName } from "../profileRequestStore";
import apiInstance from "@/lib/api";

interface LoggedInUser {
  fullName: string;
  email: string;
  profileCompletion: number;
  proposalsReceived: number;
  newMatches: number;
  isVerified: boolean;
}

export default function DashboardPage() {
  const { renderMatchInterface, matchModals } = useMatchInterface();

  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser>({
    fullName: "",
    email: "",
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
        const email: string = me.email || "";
        // Fall back to the part of the email before the @ rather than a
        // generic literal "User" label, so the banner always shows something
        // recognizable even before the person has set a display name.
        const fallbackName = email ? email.split("@")[0] : "there";
        const fullName = me.full_name || me.name || me.username || fallbackName;
        setLoggedInUser({
          fullName,
          email,
          profileCompletion: me.profile_completion ?? 72,
          proposalsReceived: me.proposals_received ?? 3,
          newMatches: me.new_matches ?? 5,
          isVerified: me.is_kyc_verified ?? false,
        });
        if (email) cacheDisplayName(email, fullName);
      } catch (error) {
        console.warn("Profile auth check failed, mapping demo context state.", error);
        setLoggedInUser({
          fullName: "",
          email: "",
          profileCompletion: 72,
          proposalsReceived: 3,
          newMatches: 5,
          isVerified: false,
        });
      }
    }
    fetchLoggedInUser();
  }, []);

  return (
    <DashboardShell>
      <UserDashboardBanner
        userName={loggedInUser.fullName || "there"}
        profileCompletion={loggedInUser.profileCompletion}
        proposalsReceived={loggedInUser.proposalsReceived}
        newMatches={loggedInUser.newMatches}
        isVerified={loggedInUser.isVerified}
      />

      {renderMatchInterface()}
      {matchModals}

      <div>
        <h2 className="text-sm font-black uppercase tracking-wider mb-3" style={{ color: "var(--text-faint)" }}>
          Profile View Requests
        </h2>
        <ProfileRequestsPanel
          currentUserEmail={loggedInUser.email || undefined}
          currentUserName={loggedInUser.fullName || undefined}
        />
      </div>
    </DashboardShell>
  );
}
