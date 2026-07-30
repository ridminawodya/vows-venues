"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import VendorSidebar from "../../VendorSidebar";
import { listEngagements, Engagement } from "@/lib/engagementApi";
import { ENGAGEMENT_STATUS_META } from "@/lib/engagementStatus";

export default function VendorEngagementsPage() {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listEngagements()
      .then(setEngagements)
      .catch((err) => console.error("Failed to load engagements", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex">
      <VendorSidebar />
      <div className="md:ml-72 p-6 pt-20 md:p-10 min-h-screen w-full vv-page">
        <div className="mb-10">
          <h1 className="text-5xl font-bold text-white">Engagements</h1>
          <p className="vv-text-muted mt-2">Couples who've requested your packages — offers, milestones, and payments.</p>
        </div>

        {loading ? (
          <p className="vv-text-muted">Loading…</p>
        ) : engagements.length === 0 ? (
          <div className="vv-card p-8">
            <p className="vv-text-muted">No requests yet — you&apos;ll appear here once a couple requests one of your packages.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {engagements.map((e) => {
              const done = e.milestones.filter((m) => m.status === "done").length;
              const statusMeta = ENGAGEMENT_STATUS_META[e.status];
              return (
                <Link key={e.id} href={`/marketplace/vendor-dashboard/engagements/${e.id}`} className="vv-card p-6 block">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{e.category.icon}</span>
                      <div>
                        <p className="font-bold text-white">
                          {e.couple.partner_one_name} &amp; {e.couple.partner_two_name}
                        </p>
                        <p className="vv-text-muted text-sm">
                          {e.category.label} · {done}/{e.milestones.length} milestones
                          {e.status === "requested" ? " · Needs your offer" : ` · LKR ${e.total_amount}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {e.couple.wedding_date && (
                        <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: "rgba(198,161,91,0.15)", color: "var(--gold)" }}>
                          💍 {new Date(e.couple.wedding_date + "T00:00:00").toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      )}
                      <span
                        className="px-3 py-1 rounded-full text-xs font-bold"
                        style={{ background: statusMeta.bg, color: statusMeta.fg }}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
