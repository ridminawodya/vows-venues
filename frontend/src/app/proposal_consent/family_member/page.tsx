"use client";

import React from "react";

import DashboardShell from "../DashboardShell";
import FamilyPortal from "../FamilyPortal";
import { useAppState } from "../AppStateContext";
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