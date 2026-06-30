"use client";

import React from "react";

import DashboardShell from "../../component/DashboardShell";
import FamilyPortal from "../../component/FamilyPortal";
import { useAppState } from "../context/AppStateContext";
import { useMatchInterface } from "../hooks/useMatchInterface";

export default function FamilyPage() {
  const { triggerNotification } = useAppState();
  const { renderMatchInterface, matchModals } = useMatchInterface();

  return (
    <DashboardShell>
      <FamilyPortal
        renderMatchInterface={renderMatchInterface}
        onProposalSent={(data: { receiverName: string; message: string }) => {
          triggerNotification(
            "Proposal Dispatched",
            `Family proposal sent to profile: ${data.receiverName}`,
            "proposal"
          );
        }}
      />
      {matchModals}
    </DashboardShell>
  );
}