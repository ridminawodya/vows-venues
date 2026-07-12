"use client";

import React, { useEffect, useState } from "react";
import { Users, UserPlus, Trash2, Mail, ShieldCheck, Eye } from "lucide-react";
import { useAppState } from "./AppStateContext";

export interface FamilyMember {
  id: string;
  name: string;
  email: string;
  relation: string;
  addedAt: string;
}

function storageKey(ownerEmail: string) {
  return `vv_family_members_${ownerEmail}`;
}

function readFamilyMembers(ownerEmail: string): FamilyMember[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey(ownerEmail));
    return raw ? (JSON.parse(raw) as FamilyMember[]) : [];
  } catch {
    return [];
  }
}

function writeFamilyMembers(ownerEmail: string, members: FamilyMember[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(storageKey(ownerEmail), JSON.stringify(members));
}

export default function FamilyAccessPanel({ ownerEmail }: { ownerEmail: string }) {
  const { triggerNotification } = useAppState();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState("Parent");

  useEffect(() => {
    setMembers(readFamilyMembers(ownerEmail));
  }, [ownerEmail]);

  const handleAdd = () => {
    if (!name.trim() || !email.trim()) return;
    const newMember: FamilyMember = {
      id: `fam_${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      relation,
      addedAt: new Date().toISOString(),
    };
    const updated = [newMember, ...members];
    setMembers(updated);
    writeFamilyMembers(ownerEmail, updated);
    triggerNotification("Family Member Added", `${newMember.name} can now view your matchmaking progress.`, "alert");
    setName("");
    setEmail("");
    setRelation("Parent");
  };

  const handleRemove = (id: string) => {
    const removed = members.find((m) => m.id === id);
    const updated = members.filter((m) => m.id !== id);
    setMembers(updated);
    writeFamilyMembers(ownerEmail, updated);
    if (removed) {
      triggerNotification("Access Revoked", `${removed.name} can no longer view your profile.`, "alert");
    }
  };

  return (
    <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-[#a93c49]/6 to-transparent px-6 py-5 border-b border-zinc-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#a93c49]/8 flex items-center justify-center">
            <Users className="w-5 h-5 text-[#a93c49]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">Family Access</h3>
            <p className="text-xs text-zinc-400 font-medium mt-0.5">
              Invite family members to view your matchmaking progress — no separate portal needed.
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_140px_auto] gap-3 items-end">
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mala Perera"
              className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#a93c49] focus:ring-2 focus:ring-[#a93c49]/10 transition-all placeholder:text-zinc-300"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="family@example.com"
              type="email"
              className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#a93c49] focus:ring-2 focus:ring-[#a93c49]/10 transition-all placeholder:text-zinc-300"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-zinc-500 mb-1.5">Relation</label>
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:border-[#a93c49] focus:ring-2 focus:ring-[#a93c49]/10 transition-all"
            >
              {["Parent", "Sibling", "Guardian", "Relative"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleAdd}
            disabled={!name.trim() || !email.trim()}
            className="h-[42px] px-5 bg-gradient-to-r from-[#a93c49] to-[#a93c49] text-white text-sm font-bold rounded-xl shadow hover:shadow-lg hover:shadow-[#a93c49]/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 justify-center"
          >
            <UserPlus className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="space-y-2.5">
          {members.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 bg-zinc-50 border border-zinc-100 rounded-2xl">
              <Users className="w-8 h-8 text-zinc-300 mb-2" />
              <p className="text-sm font-bold text-zinc-500">No family members added yet</p>
              <p className="text-xs text-zinc-400 mt-1">Add someone above to let them follow your progress.</p>
            </div>
          )}

          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between gap-4 bg-white border border-zinc-200/80 rounded-2xl px-5 py-3.5 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#a93c49]/8 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#a93c49]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-zinc-800 truncate">{m.name}</p>
                  <p className="text-xs text-zinc-400 flex items-center gap-1 truncate">
                    <Mail className="w-3 h-3" /> {m.email} · {m.relation}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-black uppercase tracking-wider">
                  <Eye className="w-3 h-3" /> View access
                </span>
                <button
                  onClick={() => handleRemove(m.id)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Remove access"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
