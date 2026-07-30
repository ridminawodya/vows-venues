"use client";

import VendorSidebar from "../../VendorSidebar";
import SupportChat from "@/components/SupportChat";

export default function VendorSupportPage() {
  return (
    <div className="flex">
      <VendorSidebar />

      <div className="md:ml-72 w-full min-h-screen p-6 pt-20 md:p-10 vv-page">
        <h1 className="text-4xl font-bold text-white">Help &amp; Support</h1>
        <p className="vv-text-muted mt-2">
          Chat directly with the Vows &amp; Venues team about your account, a booking, or anything else.
        </p>

        <div className="mt-8 max-w-2xl">
          <SupportChat />
        </div>
      </div>
    </div>
  );
}
