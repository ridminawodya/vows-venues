"use client";
import { useState } from "react";
import { useCouple } from "../context/CoupleContext";
import { accountsApi } from "@/lib/api";
import { useMutation } from "../hooks/useQuery";
import type { CoupleProfileUpdate } from "@/lib/types";
import { Badge, Card, Button, Divider, Alert } from "@/components/ui";

export default function ProfilePage() {
  const { profile, refreshProfile, loading, coupleId } = useCouple();
  const [editing, setEditing] = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [draft,   setDraft]   = useState<CoupleProfileUpdate>({});

  const saveMutation = useMutation((data: CoupleProfileUpdate) =>
    accountsApi.updateProfile(coupleId, data)
  );

  function startEdit() {
    if (!profile) return;
    setDraft({
      bride_name:    profile.bride_name,
      bride_email:   profile.bride_email,
      wedding_date:  profile.wedding_date ?? "",
      guest_count:   profile.guest_count,
      budget_min:    profile.budget_min,
      budget_max:    profile.budget_max,
      special_notes: profile.special_notes,
      district:      profile.district,
    });
    setEditing(true);
    setSaved(false);
  }

  async function handleSave() {
    const res = await saveMutation.mutate(draft);
    if (res) {
      await refreshProfile();
      setEditing(false);
      setSaved(true);
    }
  }

  if (loading) return <Skeleton />;
  if (!profile) return null;

  const initials = (profile.groom_name[0] ?? "") + (profile.bride_name[0] ?? "");

  const fields: { key: keyof CoupleProfileUpdate; label: string; type?: string }[] = [
    { key: "bride_name",   label: "Bride's name" },
    { key: "bride_email",  label: "Bride's email",   type: "email" },
    { key: "wedding_date", label: "Wedding date",    type: "date" },
    { key: "guest_count",  label: "Guest count",     type: "number" },
    { key: "district",     label: "District" },
  ];

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="font-display text-2xl text-[#1C1612]">Your profile</h2>
          <p className="text-[13px] text-[#7A6E66] mt-0.5">Manage your couple details and wedding preferences</p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
              <Button
                variant="primary"
                loading={saveMutation.loading}
                onClick={handleSave}
                icon={<CheckIcon />}
              >
                Save changes
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={startEdit} icon={<EditIcon />}>
              Edit profile
            </Button>
          )}
        </div>
      </div>

      {saved && <div className="mb-4"><Alert type="success" title="Profile updated" message="Your changes have been saved." /></div>}
      {saveMutation.error && <div className="mb-4"><Alert type="danger" title="Save failed" message={saveMutation.error} /></div>}

      <Card className="mb-4">
        {/* Avatar row */}
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-[#8B1A2F] flex items-center justify-center text-white text-xl font-display font-medium">
            {initials}
          </div>
          <div>
            <p className="font-display text-xl text-[#1C1612]">{profile.groom_name} &amp; {profile.bride_name}</p>
            <p className="text-[13px] text-[#A89F98]">Couple ID: {profile.couple_id}</p>
            <div className="flex gap-2 mt-1.5">
              {profile.verified && (
                <Badge color="success">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  Verified couple
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Divider />

        {/* Read-only fields (groom info comes from User model) */}
        <p className="text-[12px] font-medium text-[#A89F98] uppercase tracking-wider mb-4">Groom (account owner)</p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-4">
          <div>
            <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-1">Groom's name</p>
            <p className="text-[14px] font-medium text-[#1C1612]">{profile.groom_name}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-1">Groom's email</p>
            <p className="text-[14px] font-medium text-[#1C1612]">{profile.groom_email}</p>
          </div>
        </div>

        <Divider />

        <p className="text-[12px] font-medium text-[#A89F98] uppercase tracking-wider mb-4">Couple details</p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-5">
          {fields.map(({ key, label, type }) => (
            <div key={key}>
              <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-1">{label}</p>
              {editing ? (
                <input
                  type={type ?? "text"}
                  value={String(draft[key] ?? "")}
                  onChange={e => setDraft(d => ({ ...d, [key]: type === "number" ? parseInt(e.target.value) : e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none transition-all"
                />
              ) : (
                <p className="text-[14px] font-medium text-[#1C1612]">
                  {key === "wedding_date" && profile.wedding_date
                    ? new Date(profile.wedding_date).toLocaleDateString("en-LK", { day: "numeric", month: "long", year: "numeric" })
                    : String(profile[key as keyof typeof profile] ?? "—")}
                </p>
              )}
            </div>
          ))}
        </div>

        <Divider />

        {/* Budget */}
        <p className="text-[12px] font-medium text-[#A89F98] uppercase tracking-wider mb-4">Budget</p>
        <div className="grid grid-cols-2 gap-8 mb-4">
          {(["budget_min", "budget_max"] as const).map(k => (
            <div key={k}>
              <p className="text-[11px] text-[#A89F98] uppercase tracking-wider mb-1">
                {k === "budget_min" ? "Minimum" : "Maximum"} (LKR)
              </p>
              {editing ? (
                <input
                  value={String(draft[k] ?? "")}
                  onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))}
                  className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none transition-all"
                />
              ) : (
                <p className="text-[14px] font-medium text-[#1C1612]">
                  LKR {parseFloat(profile[k]).toLocaleString("en-LK")}
                </p>
              )}
            </div>
          ))}
        </div>

        <Divider />

        {/* Special notes */}
        <p className="text-[12px] font-medium text-[#A89F98] uppercase tracking-wider mb-3">Special requirements</p>
        {editing ? (
          <textarea
            value={draft.special_notes ?? ""}
            onChange={e => setDraft(d => ({ ...d, special_notes: e.target.value }))}
            className="w-full px-3 py-2 bg-[#F7F4EF] border border-[#D4CEBE] rounded-[10px] text-[14px] text-[#1C1612] focus:border-[#8B1A2F] focus:ring-2 focus:ring-[#8B1A2F]/10 outline-none resize-y min-h-[80px] transition-all"
          />
        ) : (
          <p className="text-[14px] text-[#4A3F36] leading-relaxed">{profile.special_notes || "—"}</p>
        )}
      </Card>

      {/* Account info */}
      <Card>
        <p className="text-[12px] font-medium text-[#A89F98] uppercase tracking-wider mb-4">Account</p>
        {[
          { label: "Account status", value: "Active" },
          { label: "Member since",   value: new Date(profile.created_at).toLocaleDateString("en-LK", { month: "long", year: "numeric" }) },
          { label: "Couple ID",      value: profile.couple_id },
          { label: "Last updated",   value: new Date(profile.updated_at).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" }) },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center py-2 border-b border-[#F0EBE3] last:border-none">
            <span className="text-[13px] text-[#7A6E66]">{label}</span>
            <span className="text-[13px] font-medium text-[#1C1612]">{value}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

const EditIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const CheckIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;

function Skeleton() {
  return <div className="animate-pulse space-y-4"><div className="h-8 bg-[#EDE9E1] rounded-xl w-48" /><div className="h-96 bg-[#EDE9E1] rounded-2xl" /><div className="h-40 bg-[#EDE9E1] rounded-2xl" /></div>;
}