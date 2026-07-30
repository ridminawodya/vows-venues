"use client";

import SupportChat from "@/components/SupportChat";

export default function SupportPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-black" style={{ color: "var(--text-primary)" }}>Help &amp; Support</h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
          Chat directly with our support team about your account, a booking, or anything else.
        </p>
      </div>
      <SupportChat />
    </div>
  );
}
