"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// My Partner moved from its own sidebar tab into a card on the Wedding
// Services page — redirect any old links/bookmarks there instead of 404ing.
export default function PartnerRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/proposal_consent/marriage_seeker/wedding-services");
  }, [router]);
  return null;
}
