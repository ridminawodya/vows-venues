"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, Clock, Handshake } from "lucide-react";

import { listEngagements, Engagement } from "@/lib/engagementApi";
import { ENGAGEMENT_STATUS_META } from "@/lib/engagementStatus";

function StatusBadge({ status }: { status: Engagement["status"] }) {
  const s = ENGAGEMENT_STATUS_META[status];
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: s.bg, color: s.fg }}>
      {s.label}
    </span>
  );
}

export default function EngagementsListPage() {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listEngagements()
      .then(setEngagements)
      .catch((err) => console.error("Failed to load engagements", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="p-6 border rounded-3xl border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: "var(--gold-soft)" }}>
            <Handshake className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Your Vendors</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          One dashboard per requested package — track offers, payments, and progress.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ background: "var(--bg-card)" }} />
          ))}
        </div>
      ) : engagements.length === 0 ? (
        <div className="rounded-3xl p-10 border border-white/10 flex flex-col items-center gap-4 text-center" style={{ background: "var(--bg-card)" }}>
          <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--bg-input)" }}>
            <Briefcase className="w-7 h-7" style={{ color: "var(--text-faint)" }} />
          </div>
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>No vendors requested yet</p>
          <p className="text-sm max-w-sm" style={{ color: "var(--text-muted)" }}>
            Agree with your partner on a Wedding Services category to unlock it, then browse
            and request a package.
          </p>
          <Link
            href="/proposal_consent/marriage_seeker/wedding-services"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ background: "var(--purple)" }}
          >
            Go to Wedding Services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {engagements.map((e) => {
            const done = e.milestones.filter((m) => m.status === "done").length;
            const total = e.milestones.length || 1;
            return (
              <Link
                key={e.id}
                href={`/proposal_consent/marriage_seeker/engagements/${e.id}`}
                className="p-5 border rounded-2xl transition-all hover:-translate-y-0.5"
                style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{e.category.icon}</span>
                    <div>
                      <p className="text-sm font-black" style={{ color: "var(--text-primary)" }}>{e.category.label}</p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{e.package?.name || "Awaiting offer"}</p>
                    </div>
                  </div>
                  <StatusBadge status={e.status} />
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                  <div className="h-full rounded-full" style={{ width: `${(done / total) * 100}%`, background: "var(--gold)" }} />
                </div>
                <div className="flex items-center justify-between mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {done}/{e.milestones.length} milestones
                  </span>
                  {(e.status === "requested" || e.status === "offered") ? (
                    <span className="flex items-center gap-1" style={{ color: "var(--gold)" }}>
                      <Clock className="w-3.5 h-3.5" /> {e.status === "requested" ? "Awaiting offer" : "Offer received"}
                    </span>
                  ) : e.status === "held" ? (
                    <span className="flex items-center gap-1" style={{ color: "#f59e0b" }}>
                      <Clock className="w-3.5 h-3.5" /> Pencil booked
                    </span>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
