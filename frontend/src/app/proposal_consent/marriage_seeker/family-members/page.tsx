"use client";

import React, { useEffect, useState } from "react";
import { Users, UserPlus, Trash2, Mail } from "lucide-react";

import DashboardShell from "../../DashboardShell";
import { listFamilyMembers, addFamilyMember, removeFamilyMember, FamilyMemberItem } from "../lib/weddingApi";

const RELATIONS = ["Parent", "Sibling", "Guardian", "Relative", "Friend"];

export default function FamilyMembersPage() {
  const [members, setMembers] = useState<FamilyMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState("Parent");
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setMembers(await listFamilyMembers());
    } catch (err) {
      console.error("Failed to load family members", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async () => {
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      await addFamilyMember({ name: name.trim(), email: email.trim(), relation });
      setName("");
      setEmail("");
      setRelation("Parent");
      await load();
    } catch (err) {
      console.error("Failed to add family member", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: number) => {
    try {
      await removeFamilyMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error("Failed to remove family member", err);
    }
  };

  return (
    <DashboardShell>
      <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
            <Users className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Family Members</h2>
        </div>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Invite trusted family members to log in and view your wedding progress — read-only, they
          can't edit anything. If the email you enter already has an account, they're linked
          instantly; otherwise they'll be linked automatically the moment they sign up.
        </p>
      </div>

      <div className="rounded-2xl p-5 border border-white/10 flex flex-col sm:flex-row gap-3" style={{ background: "var(--bg-card)" }}>
        <input
          placeholder="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 p-3 rounded-xl text-sm outline-none"
          style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
        />
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 p-3 rounded-xl text-sm outline-none"
          style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
        />
        <select
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
          className="p-3 rounded-xl text-sm outline-none"
          style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
        >
          {RELATIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <button
          onClick={handleAdd}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white disabled:opacity-60"
          style={{ background: "var(--purple)" }}
        >
          <UserPlus className="w-4 h-4" /> Add
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading...</p>
        ) : members.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>No family members added yet.</p>
        ) : (
          members.map((m) => (
            <div key={m.id} className="rounded-2xl p-4 border border-white/10 flex items-center justify-between" style={{ background: "var(--bg-card)" }}>
              <div>
                <p className="font-bold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
                  {m.name}
                  {m.is_linked && (
                    <span
                      className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(74,222,128,0.15)", color: "#4ade80" }}
                    >
                      Linked
                    </span>
                  )}
                </p>
                <p className="text-xs flex items-center gap-1" style={{ color: "var(--text-faint)" }}>
                  <Mail className="w-3 h-3" /> {m.email} · {m.relation}
                </p>
              </div>
              <button onClick={() => handleRemove(m.id)} className="p-2 rounded-lg hover:bg-white/5">
                <Trash2 className="w-4 h-4 text-rose-400" />
              </button>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
