"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  Heart,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Star,
  Filter,
  RefreshCw,
  ChevronRight,
  MapPin,
  BookOpen,
  Briefcase,
  MessageSquare,
  Shield,
  AlertCircle,
  Eye,
  BarChart3,
} from "lucide-react";
import SendProposalForm from "./SendProposalForm";
import ProposalCard from "./ProposalCard";
import apiInstance from "@/services/api";

// ─── Types ──────────────────────────────────────────────────────────────────

interface FamilyPortalProps {
  onProposalSent?: (data: { receiverName: string; message: string }) => void;
  renderMatchInterface: () => React.ReactNode;
}

interface ReceivedProposal {
  id: string;
  senderName: string;
  age: number;
  location: string;
  profession: string;
  compatibility: number;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  timestamp: string;
  message?: string;
  avatarColor: string;
}

type ActiveView = "overview" | "proposals" | "send" | "requirements";

// ─── Stat card ──────────────────────────────────────────────────────────────

const StatCard = ({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) => (
  <div className={`relative bg-white border rounded-2xl p-5 overflow-hidden group hover:shadow-md transition-all`}
    style={{ borderColor: `${color}22` }}>
    <div className="absolute top-0 right-0 w-20 h-20 rounded-full opacity-5 -translate-y-6 translate-x-6"
      style={{ background: color }} />
    <div className="flex items-start justify-between">
      <div>
        <p className="text-[11px] font-black uppercase tracking-wider text-zinc-400">{label}</p>
        <p className="text-3xl font-black mt-1" style={{ color }}>{value}</p>
        {sub && <p className="text-[11px] text-zinc-400 mt-1 font-medium">{sub}</p>}
      </div>
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
    </div>
  </div>
);

// ─── Requirement builder ─────────────────────────────────────────────────────

interface Requirements {
  ageMin: string;
  ageMax: string;
  religion: string;
  province: string;
  education: string;
  profession: string;
  notes: string;
}

const RequirementBuilder = ({
  requirements,
  setRequirements,
  onSave,
  saved,
}: {
  requirements: Requirements;
  setRequirements: React.Dispatch<React.SetStateAction<Requirements>>;
  onSave: () => void;
  saved: boolean;
}) => {
  const field = (label: string, key: keyof Requirements, placeholder: string, type = "text") => (
    <div>
      <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">{label}</label>
      <input
        type={type}
        value={requirements[key]}
        onChange={(e) => setRequirements((prev) => ({ ...prev, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#4a1225] focus:ring-2 focus:ring-[#4a1225]/10 transition-all placeholder:text-zinc-300"
      />
    </div>
  );

  const select = (label: string, key: keyof Requirements, options: string[]) => (
    <div>
      <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">{label}</label>
      <select
        value={requirements[key]}
        onChange={(e) => setRequirements((prev) => ({ ...prev, [key]: e.target.value }))}
        className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#4a1225] focus:ring-2 focus:ring-[#4a1225]/10 transition-all appearance-none"
      >
        <option value="">Any</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        {field("Min Age", "ageMin", "e.g. 24", "number")}
        {field("Max Age", "ageMax", "e.g. 35", "number")}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {select("Religion", "religion", ["Buddhism", "Hinduism", "Islam", "Christianity", "Catholic"])}
        {select("Province", "province", ["Western", "Central", "Southern", "Northern", "Eastern", "North Western", "North Central", "Uva", "Sabaragamuwa"])}
        {select("Education", "education", ["O/L", "A/L", "Diploma", "Bachelor's Degree", "Master's Degree", "PhD"])}
        {field("Profession", "profession", "e.g. Engineer, Doctor…")}
      </div>
      <div>
        <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">Additional Notes</label>
        <textarea
          value={requirements.notes}
          onChange={(e) => setRequirements((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Any specific family requirements, horoscope preferences, etc."
          rows={3}
          className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-700 focus:outline-none focus:border-[#4a1225] focus:ring-2 focus:ring-[#4a1225]/10 transition-all placeholder:text-zinc-300 resize-none"
        />
      </div>
      <button
        onClick={onSave}
        className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
          saved
            ? "bg-green-500 text-white"
            : "bg-gradient-to-r from-[#4a1225] to-[#7d1f3f] text-white shadow-md hover:shadow-lg hover:shadow-[#4a1225]/20"
        }`}
      >
        {saved ? (
          <><CheckCircle2 className="w-4 h-4" /> Requirements Saved</>
        ) : (
          <><Shield className="w-4 h-4" /> Save Requirements</>
        )}
      </button>
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

export default function FamilyPortal({ onProposalSent, renderMatchInterface }: FamilyPortalProps) {
  const [activeView, setActiveView] = useState<ActiveView>("overview");
  const [proposals, setProposals] = useState<ReceivedProposal[]>([]);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "accepted" | "rejected">("all");
  const [loading, setLoading] = useState(false);
  const [requirementsSaved, setRequirementsSaved] = useState(false);
  const [requirements, setRequirements] = useState<Requirements>({
    ageMin: "",
    ageMax: "",
    religion: "",
    province: "",
    education: "",
    profession: "",
    notes: "",
  });

  // Seed mock proposals
  useEffect(() => {
    setProposals([
      {
        id: "p1",
        senderName: "Kasun Perera",
        age: 29,
        location: "Colombo, Western",
        profession: "Software Engineer",
        compatibility: 87,
        status: "pending",
        timestamp: "2 hours ago",
        message: "I come from a traditional family and value strong family bonds. Looking for a life partner who shares similar values.",
        avatarColor: "#4a1225",
      },
      {
        id: "p2",
        senderName: "Nuwan Silva",
        age: 32,
        location: "Kandy, Central",
        profession: "Medical Doctor",
        compatibility: 74,
        status: "accepted",
        timestamp: "Yesterday",
        message: "Greetings! I am a doctor working at Kandy General Hospital. Hope to find a compatible match.",
        avatarColor: "#2d5a87",
      },
      {
        id: "p3",
        senderName: "Dinesh Fernando",
        age: 27,
        location: "Galle, Southern",
        profession: "Business Analyst",
        compatibility: 61,
        status: "pending",
        timestamp: "3 days ago",
        avatarColor: "#1a6b3c",
      },
    ]);
  }, []);

  // Backend fetch
  const fetchProposals = async () => {
    setLoading(true);
    try {
      const res = await apiInstance.get("/proposals/received/");
      if (res.data && Array.isArray(res.data)) {
        const mapped: ReceivedProposal[] = res.data.map((p: any) => ({
          id: String(p.id),
          senderName: p.sender_name || "Unknown",
          age: p.sender_age || 0,
          location: `${p.sender_district || ""}, ${p.sender_province || ""}`.trim().replace(/^,\s*/, ""),
          profession: p.sender_profession || "",
          compatibility: p.compatibility_score || 0,
          status: p.status || "pending",
          timestamp: p.created_at ? new Date(p.created_at).toLocaleDateString() : "",
          message: p.message || "",
          avatarColor: "#4a1225",
        }));
        setProposals(mapped);
      }
    } catch (err) {
      console.error("Failed to fetch proposals:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id: string) => {
    try {
      await apiInstance.patch(`/proposals/${id}/`, { status: "accepted" });
    } catch {}
    setProposals((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "accepted" } : p))
    );
  };

  const handleDecline = async (id: string) => {
    try {
      await apiInstance.patch(`/proposals/${id}/`, { status: "rejected" });
    } catch {}
    setProposals((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "rejected" } : p))
    );
  };

  const handleSaveRequirements = async () => {
    try {
      await apiInstance.post("/family/requirements/", requirements);
    } catch {}
    setRequirementsSaved(true);
    setTimeout(() => setRequirementsSaved(false), 3000);
  };

  const filteredProposals = proposals.filter(
    (p) => filterStatus === "all" || p.status === filterStatus
  );

  const pendingCount = proposals.filter((p) => p.status === "pending").length;
  const acceptedCount = proposals.filter((p) => p.status === "accepted").length;
  const rejectedCount = proposals.filter((p) => p.status === "rejected").length;

  // ── Nav tabs ───────────────────────────────────────────────────────────────
  const views: { key: ActiveView; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: "overview", label: "Overview", icon: BarChart3 },
    { key: "proposals", label: "Proposals", icon: Heart, badge: pendingCount },
    { key: "requirements", label: "Requirements", icon: Filter },
    { key: "send", label: "Send Proposal", icon: Send },
  ];

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-r from-[#4a1225] via-[#5c1a2e] to-[#2d0a16] rounded-3xl p-7 text-white overflow-hidden shadow-xl">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/[0.03] -translate-y-32 translate-x-32 pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 w-48 h-48 rounded-full bg-[#d4af37]/5 translate-y-24 pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#d4af37]/15 border border-[#d4af37]/20 flex items-center justify-center">
              <Users className="w-7 h-7 text-[#d4af37]" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold">Vows & Venues</p>
              <h2 className="text-xl font-black tracking-wide text-white">Family Guardian Workspace</h2>
              <p className="text-xs text-white/50 mt-0.5">Manage proposals on behalf of your family member</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchProposals}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 border border-white/10 rounded-xl text-xs font-bold text-white/80 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="relative grid grid-cols-3 gap-3 mt-6">
          {[
            { label: "Pending", value: pendingCount, color: "#d4af37" },
            { label: "Accepted", value: acceptedCount, color: "#22c55e" },
            { label: "Declined", value: rejectedCount, color: "#ef4444" },
          ].map((s) => (
            <div key={s.label} className="bg-white/8 border border-white/10 rounded-xl p-3 text-center">
              <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
              <p className="text-[11px] text-white/40 font-bold uppercase tracking-wider mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tab navigation ──────────────────────────────────────────────────── */}
      <div className="flex gap-1.5 bg-white border border-zinc-200/80 rounded-2xl p-1.5 shadow-sm overflow-x-auto">
        {views.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            onClick={() => setActiveView(key)}
            className={`flex-1 min-w-[100px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
              activeView === key
                ? "bg-[#4a1225] text-white shadow-md"
                : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {badge !== undefined && badge > 0 && (
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                activeView === key ? "bg-[#d4af37] text-[#4a1225]" : "bg-red-500 text-white"
              }`}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Overview ────────────────────────────────────────────────────────── */}
      {activeView === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Proposals" value={proposals.length} icon={Heart} color="#4a1225" sub="All time" />
            <StatCard label="Awaiting Review" value={pendingCount} icon={Clock} color="#d4af37" sub="Needs action" />
            <StatCard label="Accepted" value={acceptedCount} icon={CheckCircle2} color="#22c55e" sub="Moving forward" />
            <StatCard label="Declined" value={rejectedCount} icon={XCircle} color="#ef4444" sub="Not suitable" />
          </div>

          {/* Current match panel */}
          <div className="bg-white border border-zinc-200/80 rounded-3xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#4a1225]" />
                <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">Current Match Profile</h3>
              </div>
              <span className="text-[11px] text-zinc-400 font-medium">Reviewing on behalf of family member</span>
            </div>
            <div className="p-6">
              {renderMatchInterface()}
            </div>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "Review Proposals", sub: `${pendingCount} pending`, icon: Heart, view: "proposals" as ActiveView, color: "#4a1225" },
              { label: "Set Requirements", sub: "Define match criteria", icon: Filter, view: "requirements" as ActiveView, color: "#7d5a00" },
              { label: "Send a Proposal", sub: "Reach out to a profile", icon: Send, view: "send" as ActiveView, color: "#1a6b3c" },
            ].map((a) => (
              <button
                key={a.view}
                onClick={() => setActiveView(a.view)}
                className="group flex items-center gap-4 bg-white border border-zinc-200/80 rounded-2xl p-5 hover:shadow-md hover:border-[#d4af37]/30 transition-all text-left"
              >
                <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${a.color}12` }}>
                  <a.icon className="w-5 h-5" style={{ color: a.color }} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-zinc-800">{a.label}</p>
                  <p className="text-[11px] text-zinc-400 font-medium">{a.sub}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Proposals list ───────────────────────────────────────────────────── */}
      {activeView === "proposals" && (
        <div className="space-y-5">
          {/* Filter bar */}
          <div className="flex items-center gap-2 bg-white border border-zinc-200/80 rounded-2xl p-1.5 shadow-sm w-fit">
            {(["all", "pending", "accepted", "rejected"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterStatus(f)}
                className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                  filterStatus === f
                    ? "bg-[#4a1225] text-white shadow"
                    : "text-zinc-400 hover:text-zinc-700"
                }`}
              >
                {f}
                {f !== "all" && (
                  <span className="ml-1.5 opacity-60">
                    ({f === "pending" ? pendingCount : f === "accepted" ? acceptedCount : rejectedCount})
                  </span>
                )}
              </button>
            ))}
          </div>

          {loading && (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-[#4a1225] animate-spin" />
            </div>
          )}

          {!loading && filteredProposals.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 bg-white border border-zinc-200/80 rounded-3xl">
              <div className="w-14 h-14 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
                <Heart className="w-7 h-7 text-zinc-300" />
              </div>
              <p className="text-sm font-bold text-zinc-500">No proposals in this category</p>
              <p className="text-xs text-zinc-400 mt-1">Proposals will appear here once received</p>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredProposals.map((p) => (
              <ProposalCard
                key={p.id}
                {...p}
                onAccept={() => handleAccept(p.id)}
                onDecline={() => handleDecline(p.id)}
                onView={() => {}}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Requirements ────────────────────────────────────────────────────── */}
      {activeView === "requirements" && (
        <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#4a1225]/6 to-transparent px-6 py-5 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#4a1225]/8 flex items-center justify-center">
                <Filter className="w-5 h-5 text-[#4a1225]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">Match Requirements</h3>
                <p className="text-xs text-zinc-400 font-medium mt-0.5">
                  Define the criteria for ideal matches for your family member
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="mb-5 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 font-medium leading-relaxed">
                These requirements will be used to filter and prioritise match suggestions for your family member.
                All fields are optional — leave blank to keep open.
              </p>
            </div>
            <RequirementBuilder
              requirements={requirements}
              setRequirements={setRequirements}
              onSave={handleSaveRequirements}
              saved={requirementsSaved}
            />
          </div>
        </div>
      )}

      {/* ── Send proposal ────────────────────────────────────────────────────── */}
      {activeView === "send" && (
        <div className="space-y-4">
          <div className="bg-[#4a1225]/5 border border-[#4a1225]/10 rounded-2xl px-5 py-4 flex items-start gap-3">
            <Shield className="w-4 h-4 text-[#4a1225] flex-shrink-0 mt-0.5" />
            <p className="text-xs text-zinc-600 font-medium leading-relaxed">
              As a family guardian, proposals you send will be clearly marked as
              <span className="font-bold text-[#4a1225]"> family-initiated</span>. The recipient's family will be notified accordingly.
            </p>
          </div>
          <SendProposalForm
            onSend={(data) => {
              onProposalSent?.(data);
              setActiveView("overview");
            }}
            onCancel={() => setActiveView("overview")}
          />
        </div>
      )}
    </div>
  );
}