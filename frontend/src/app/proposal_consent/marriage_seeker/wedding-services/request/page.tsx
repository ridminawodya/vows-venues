"use client";

import React from "react";
import { useRouter } from "next/navigation";

import DashboardShell from "../../../DashboardShell";
import WeddingServicesForm from "../WeddingServicesForm";

export default function WeddingServicesRequestPage() {
  const router = useRouter();

  return (
    <DashboardShell>
      <WeddingServicesForm
        onComplete={() => router.push("/proposal_consent/marriage_seeker/wedding-services")}
      />
    </DashboardShell>
  );
}
