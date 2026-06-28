"use client";

import React, { useMemo, useState } from "react";
import { Heart, ShieldCheck, FileText, X } from "lucide-react";

export interface FamilyProposal {
  id: string;
  occupation?: string;
  profession?: string;
  age: number;
  location: string;
  compatibility: number;
  summary?: string;
  status: "pending" | "interested" | "accepted" | "declined";
  fullName?: string;
  fromName?: string;
  forMember?: string;
  email?: string;
  phone?: string;
  receivedTime?: string;
  familyNotes?: string;
}

interface MatrimonialPlatformProps {
  initialProposals?: FamilyProposal[];
}

export default function FamilyPortal({ initialProposals = [] }: MatrimonialPlatformProps) {
  const [proposals, setProposals] = useState<FamilyProposal[]>(
    initialProposals.length
      ? initialProposals
      : [
          {
            id: "F-001",
            occupation: "Senior Software Engineer",
            age: 28,
            location: "Colombo, Sri Lanka",
            compatibility: 89,
            summary: "Highly recommended by common family friends.",
            status: "pending",
            fullName: "Aditya R. Sharma",
            email: "aditya.sharma@vowsvenues.online",
            phone: "+94 77 123 4567",
            receivedTime: "2 hours ago",
          },
          {
            id: "F-002",
            occupation: "Product Designer",
            age: 26,
            location: "Kandy, Sri Lanka",
            compatibility: 82,
            summary: "Works in UX at a local studio.",
            status: "pending",
            fullName: "Priya K.",
            email: "priya.k@example.com",
            phone: "+94 71 987 6543",
            receivedTime: "1 day ago",
          },
        ]
  );

  const [selectedProposal, setSelectedProposal] = useState<FamilyProposal | null>(null);
  const [modalType, setModalType] = useState<"interest" | "preview" | null>(null);
  const [interestMessage, setInterestMessage] = useState(
    "Hello, we are interested in viewing your profile. Please accept our request to proceed."
  );

  const stats = useMemo(
    () => ({
      pending: proposals.filter((proposal) => proposal.status === "pending").length,
      interested: proposals.filter((proposal) => proposal.status === "interested").length,
      accepted: proposals.filter((proposal) => proposal.status === "accepted").length,
      declined: proposals.filter((proposal) => proposal.status === "declined").length,
    }),
    [proposals]
  );

  const visibleProposals = proposals.filter((proposal) => proposal.status !== "declined");

  const sendInterest = (proposal: FamilyProposal) => {
    setSelectedProposal(proposal);
    setModalType("interest");
  };

  const handleSendInterest = () => {
    if (!selectedProposal) return;
    setProposals((prev) =>
      prev.map((proposal) =>
        proposal.id === selectedProposal.id ? { ...proposal, status: "interested" } : proposal
      )
    );
    setModalType("preview");
  };

  const handleViewProfile = (proposal: FamilyProposal) => {
    if (proposal.status === "pending") return;
    setSelectedProposal(proposal);
    setModalType("preview");
  };

  const handleReveal = () => {
    if (!selectedProposal) return;
    setProposals((prev) =>
      prev.map((proposal) =>
        proposal.id === selectedProposal.id ? { ...proposal, status: "accepted" } : proposal
      )
    );
    setModalType(null);
  };

  const handleDecline = (proposal: FamilyProposal) => {
    setProposals((prev) =>
      prev.map((item) => (item.id === proposal.id ? { ...item, status: "declined" } : item))
    );
  };

  return (
    <div className="flex flex-col gap-8 w-full">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="p-4 bg-red-50 text-[#4a1c24] rounded-xl">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-3xl font-extrabold text-gray-900">{stats.pending}</p>
            <p className="text-sm text-gray-500 font-semibold">Pending Requests</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="p-4 bg-amber-50 text-amber-600 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-3xl font-extrabold text-gray-900">{stats.interested}</p>
            <p className="text-sm text-gray-500 font-semibold">Interest Sent</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-5">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-3xl font-extrabold text-emerald-600">{stats.accepted}</p>
            <p className="text-sm text-gray-500 font-semibold">Accepted Profiles</p>
          </div>
        </div>
      </div>

      <div className="w-full flex flex-col gap-6">
        {visibleProposals.length ? (
          visibleProposals.map((proposal) => (
            <div key={proposal.id} className="rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#7f2436] text-xl font-bold text-white">
                    {proposal.fullName?.charAt(0) ?? proposal.fromName?.charAt(0) ?? "H"}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-zinc-900">Hidden Profile</h3>
                    <p className="mt-1 text-sm text-zinc-500">{proposal.age} • {proposal.location} • {proposal.occupation ?? proposal.profession}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] ${
                  proposal.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
                }`}>
                  {proposal.status}
                </span>
              </div>
              <p className="mt-4 text-sm leading-7 text-zinc-700">{proposal.summary}</p>
              {proposal.status === "accepted" && (
                <div className="mt-5 rounded-[1.5rem] bg-[#f8f8ff] p-4 shadow-sm">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-3xl bg-white p-4">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Name</p>
                      <p className="mt-2 font-semibold text-zinc-900">{proposal.fullName}</p>
                    </div>
                    <div className="rounded-3xl bg-white p-4">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Email</p>
                      <p className="mt-2 font-semibold text-zinc-900">{proposal.email}</p>
                    </div>
                    <div className="rounded-3xl bg-white p-4">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Phone</p>
                      <p className="mt-2 font-semibold text-zinc-900">{proposal.phone}</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={() => handleDecline(proposal)}
                  className="rounded-full border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 transition"
                >
                  Decline
                </button>
                <button
                  onClick={() => sendInterest(proposal)}
                  className="rounded-full bg-[#4a1225] px-5 py-3 text-sm font-semibold text-white hover:bg-[#33131d] transition"
                >
                  Send Interest
                </button>
                <button
                  onClick={() => handleViewProfile(proposal)}
                  disabled={proposal.status === "pending"}
                  className={`rounded-full border px-5 py-3 text-sm font-semibold transition ${
                    proposal.status === "pending" ? "border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed" : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50"
                  }`}
                >
                  View Profile
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[1.75rem] border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
            No active proposals available.
          </div>
        )}
      </div>

      {modalType === "interest" && selectedProposal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-[2rem] bg-white p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-zinc-900">Send Interest to View</h2>
                <p className="mt-2 text-sm text-zinc-600">Tell the seeker that your family is interested in seeing the profile.</p>
              </div>
              <button onClick={() => setModalType(null)} className="rounded-full border border-zinc-200 p-3">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6">
              <label className="block text-sm font-semibold text-zinc-900">Message</label>
              <textarea
                value={interestMessage}
                onChange={(event) => setInterestMessage(event.target.value)}
                className="mt-2 h-36 w-full rounded-3xl border border-zinc-200 bg-[#fafafa] p-4 text-sm text-zinc-900 outline-none transition focus:border-[#4a1225]"
              />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={handleSendInterest}
                className="rounded-full bg-[#4a1225] px-6 py-3 text-sm font-semibold text-white hover:bg-[#33131d] transition"
              >
                Send Interest
              </button>
              <button
                onClick={() => setModalType(null)}
                className="rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {modalType === "preview" && selectedProposal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4">
          <div className="mx-auto w-full max-w-4xl rounded-[2rem] bg-white p-8 shadow-2xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-[#7f2436]">Profile Preview</p>
                <h2 className="mt-3 text-3xl font-black text-zinc-900">Review the seeker summary</h2>
                <p className="mt-2 text-sm text-zinc-600">If you say okay, the profile can be viewed. Once accepted, the hidden name, email, and phone will display.</p>
              </div>
              <button onClick={() => setModalType(null)} className="rounded-full border border-zinc-200 p-3">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_0.55fr]">
              <div className="rounded-[2rem] border border-zinc-200 bg-[#faf5f3] p-6">
                <div className="grid gap-5 md:grid-cols-[0.6fr_1fr]">
                  <div className="rounded-[2rem] bg-zinc-200 p-6 text-center">
                    <div className="mx-auto mb-5 h-40 w-40 rounded-full bg-zinc-300 blur-sm" />
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-600">Hidden Profile Photo</p>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-3xl bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Age</p>
                      <p className="mt-2 text-3xl font-black text-zinc-900">{selectedProposal.age}</p>
                    </div>
                    <div className="rounded-3xl bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Occupation</p>
                      <p className="mt-2 text-xl font-black text-zinc-900">{selectedProposal.occupation}</p>
                    </div>
                    <div className="rounded-3xl bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Location</p>
                      <p className="mt-2 text-xl font-black text-zinc-900">{selectedProposal.location}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 rounded-[2rem] border border-zinc-200 bg-white p-6">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Summary</p>
                  <p className="mt-3 text-sm leading-7 text-zinc-700">{selectedProposal.summary}</p>
                </div>
              </div>
              <div className="space-y-5">
                <div className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-[#7f2436]">Compatibility</p>
                      <h3 className="mt-3 text-2xl font-black text-zinc-900">{selectedProposal.compatibility}%</h3>
                    </div>
                    <div className="rounded-full bg-[#f4ebe8] px-4 py-2 text-sm font-semibold text-[#7f2436]">{selectedProposal.status === "interested" ? "Interest Sent" : "Preview"}</div>
                  </div>
                </div>
                <div className="rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-[#4a1225]" />
                    <h3 className="text-xl font-black text-zinc-900">Ready to reveal</h3>
                  </div>
                  <p className="mt-4 text-sm text-zinc-600">Once you say okay, the seeker profile can be viewed. If accepted, the name, email, and phone will be displayed.</p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={handleReveal}
                className="rounded-full bg-[#4a1225] px-6 py-3 text-sm font-semibold text-white hover:bg-[#33131d] transition"
              >
                Okay, reveal contact details
              </button>
              <button
                onClick={() => setModalType(null)}
                className="rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition"
              >
                Not yet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
