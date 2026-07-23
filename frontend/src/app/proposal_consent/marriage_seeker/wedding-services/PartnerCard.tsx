"use client";

import React, { useEffect, useState } from "react";
import { Heart, Mail, Phone, MapPin, Briefcase, Loader2, Check, X, Send } from "lucide-react";

import {
  getMyCoupleProfile,
  inviteCouple,
  confirmCoupleProposal,
  declineCoupleProposal,
  CoupleProfileDTO,
} from "../lib/matchApi";

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/5 last:border-0">
      <span style={{ color: "var(--text-faint)" }}>{icon}</span>
      <span className="text-xs font-bold uppercase tracking-wider w-24 flex-shrink-0" style={{ color: "var(--text-faint)" }}>
        {label}
      </span>
      <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
        {value}
      </span>
    </div>
  );
}

// My Partner — embedded as a card on the Wedding Services page rather than
// its own sidebar tab, since it's most relevant right alongside the
// services a couple is planning together.
export default function PartnerCard() {
  const [loading, setLoading] = useState(true);
  const [couple, setCouple] = useState<CoupleProfileDTO | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [responding, setResponding] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await getMyCoupleProfile();
      setCouple(data);
    } catch (err) {
      console.error("Failed to load partner details", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setError("");
    try {
      const data = await inviteCouple(inviteEmail.trim());
      setCouple(data);
      setInviteEmail("");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Could not send the invite. Please try again.");
    } finally {
      setInviting(false);
    }
  };

  const handleConfirm = async () => {
    if (!couple?.id) return;
    setResponding(true);
    try {
      await confirmCoupleProposal(couple.id);
      await load();
    } catch (err) {
      console.error("Failed to confirm", err);
      setError("Could not confirm. Please try again.");
    } finally {
      setResponding(false);
    }
  };

  const handleDecline = async () => {
    if (!couple?.id) return;
    setResponding(true);
    try {
      await declineCoupleProposal(couple.id);
      await load();
    } catch (err) {
      console.error("Failed to decline", err);
      setError("Could not decline. Please try again.");
    } finally {
      setResponding(false);
    }
  };

  const confirmed = couple?.exists && couple.status === "confirmed";

  if (loading) {
    return (
      <div className="rounded-3xl p-6 border border-white/10 flex items-center gap-2" style={{ background: "var(--bg-card)", color: "var(--text-muted)" }}>
        <Loader2 className="w-4 h-4 animate-spin" /> Loading your partner's details…
      </div>
    );
  }

  return (
    <div className="rounded-3xl p-6 border border-white/10 space-y-4" style={{ background: "var(--bg-card)" }}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "var(--gold-soft)" }}>
          <Heart className="w-5 h-5" style={{ color: "var(--gold)" }} />
        </div>
        <div>
          <h2 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>My Partner</h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Revealed once you're a confirmed couple.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl p-3 border border-red-400/30 bg-red-400/10 text-xs text-red-300">
          {error}
        </div>
      )}

      {!confirmed ? (
        <div className="space-y-3">
          {!couple?.exists && (
            <>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Already have a partner? Enter their account email to invite them — once they
                accept, you'll both see the same shared wedding dashboard.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="partner@email.com"
                  className="flex-1 p-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "var(--bg-input)", color: "var(--text-primary)", border: "1px solid rgba(255,255,255,0.1)" }}
                />
                <button
                  onClick={handleInvite}
                  disabled={inviting || !inviteEmail.trim()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-60"
                  style={{ background: "var(--purple)" }}
                >
                  {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Invite
                </button>
              </div>
              <p className="text-[11px]" style={{ color: "var(--text-faint)" }}>
                No account yet? No problem — they'll get an email, and signing up with this exact address links them straight to you.
              </p>
            </>
          )}

          {couple?.exists && couple.status === "pending" && couple.am_i_initiator && (
            <p className="text-sm font-bold flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--gold)" }} />
              {couple.partner_registered
                ? <>Waiting for {couple.partner_name || couple.partner_email || "your partner"} to accept your invite…</>
                : <>Waiting for {couple.partner_email || "your partner"} to sign up — they'll be linked to you automatically…</>}
            </p>
          )}

          {couple?.exists && couple.status === "pending" && !couple.am_i_initiator && (
            <>
              <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                {couple.partner_name || couple.partner_email} invited you to be their wedding partner
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleConfirm}
                  disabled={responding}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ background: "var(--purple)" }}
                >
                  <Check className="w-4 h-4" /> Accept
                </button>
                <button
                  onClick={handleDecline}
                  disabled={responding}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black flex-shrink-0"
              style={{ background: "var(--purple)", color: "white" }}
            >
              {(couple?.partner_name || couple?.partner_email || "?").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-lg font-black" style={{ color: "var(--text-primary)" }}>
                {couple?.partner_name || "Your Partner"}
              </p>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--gold)" }}>
                Couple ID: {couple?.couple_id}
              </p>
            </div>
          </div>

          <div>
            <DetailRow icon={<Mail className="w-4 h-4" />} label="Email" value={couple?.partner_email} />
            <DetailRow icon={<Phone className="w-4 h-4" />} label="Phone" value={couple?.partner_phone} />
            <DetailRow icon={<MapPin className="w-4 h-4" />} label="District" value={couple?.partner_district} />
            <DetailRow icon={<Briefcase className="w-4 h-4" />} label="Profession" value={couple?.partner_profession} />
          </div>

          {couple?.partner_bio && (
            <p
              className="text-sm leading-relaxed italic rounded-xl p-3"
              style={{ background: "var(--bg-input)", color: "var(--text-muted)" }}
            >
              &ldquo;{couple.partner_bio}&rdquo;
            </p>
          )}
        </div>
      )}
    </div>
  );
}
