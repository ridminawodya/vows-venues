"use client";

import React, { useEffect, useState } from "react";

import DashboardShell from "../../component/DashboardShell";
import UserDashboardBanner from "../../component/UserDashboardBanner";
import { useMatchInterface } from "../hooks/useMatchInterface";
import apiInstance from "@/services/api";

interface LoggedInUser {
  fullName: string;
  profileCompletion: number;
  proposalsReceived: number;
  newMatches: number;
  isVerified: boolean;
}

export default function DashboardPage() {
  const { renderMatchInterface, matchModals } = useMatchInterface();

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

  return (
    <DashboardShell>
      <UserDashboardBanner
        userName={loggedInUser.fullName}
        profileCompletion={loggedInUser.profileCompletion}
        proposalsReceived={loggedInUser.proposalsReceived}
        newMatches={loggedInUser.newMatches}
        isVerified={loggedInUser.isVerified}
      />
      {renderMatchInterface()}
      {matchModals}
    </DashboardShell>
  );
}