"use client";

import { useRouter } from "next/navigation";

import WeddingServicesForm from "../WeddingServicesForm";

export default function WeddingServicesRequestPage() {
  const router = useRouter();

  return (
    <WeddingServicesForm
      onComplete={() => router.push("/proposal_consent/marriage_seeker/wedding-services")}
    />
  );
}
