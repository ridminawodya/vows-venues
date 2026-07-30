// UPDATED FILE — proposal_consent/marriage_seeker/couple-room/page.tsx
//
// Built on your original couple-room. Kept: propose / confirm / decline, the
// reveal screen, and the "already confirmed → dashboard" redirect. Added, per
// the goal (show match details + chat only, then the dashboard):
//   • real match details, pulled from fetchCards() by profile id, shown as
//     ANONYMOUS attributes (age / city / job / bio) — no name or contact until
//     the couple is confirmed;
//   • the chat embedded inline (no more routing out to /chat);
//   • a background poll so the initiator's "waiting" flips to the reveal
//     screen the moment the other side confirms.
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Send,
  Heart,
  MapPin,
  Briefcase,
  GraduationCap,
  Sparkles,
  Check,
  Loader2,
  ShieldCheck,
  Flag,
  X,
  Eye,
} from "lucide-react";

import CoupleRoomShell from "../../Coupleroomshell";
import { useMatchInterface } from "../../hooks/useMatchInterface";
import IncomingMatchRequestsPanel from "../IncomingMatchRequestsPanel";
import {
  listMyInterests,
  getInterestStatus,
  MatchInterestDTO,
  getMyCoupleProfile,
  proposeCouple,
  listPendingCoupleProposals,
  confirmCoupleProposal,
  declineCoupleProposal,
  CoupleProfileDTO,
  fetchCardById,
  MatchCard,
  listConversations,
  fetchMessages,
  sendMessage,
  ChatMessage,
  endMatch,
  reportUser,
  REPORT_REASONS,
  requestProfileReveal,
} from "../lib/matchApi";

// Confirmed couples land in the same shared Wedding Services area that
// direct (non-matchmaking) signups use — see AppStateContext's serviceMode.
const MAIN_DASHBOARD_ROUTE = "/proposal_consent/marriage_seeker/wedding-services";
const STATUS_POLL_MS = 4000;
const MESSAGE_POLL_MS = 5000;

interface MutualMatch {
  interest: MatchInterestDTO;
  otherProfileId: number;
  conversationId: string | null;
  otherUserId: number | null; // the other participant's USER id, for chat alignment
  card: MatchCard | null; // anonymous attributes (age/city/job/bio…)
}

type CtaKind = "propose" | "waiting" | "respond" | "blocked";

// Fully anonymized view of a MatchCard for display in Couple Room until
// both sides request a profile reveal (interest.profile_revealed) — name
// and photo were already gated server-side (null unless revealed), but
// age/location/profession/education came back as real values from the
// card endpoint (legitimate for the browsing feed), so those are
// generalized here purely for display, not by the API.
function anonymizedDisplay(card: MatchCard | null, revealed: boolean) {
  const name = revealed ? card?.full_name : null;
  return {
    name: name || "Anonymous Match",
    photo: revealed ? card?.photo : null,
    ageText: revealed
      ? (card?.age ? `${card.age} yrs` : card?.age_range || "—")
      : card?.age_range || "Age range hidden",
    location: revealed
      ? [card?.district, card?.province].filter(Boolean).join(", ")
      : card?.province || "Region hidden",
    profession: revealed ? card?.profession : card?.profession_category || "Profession hidden",
    education: revealed ? card?.education_level : "",
  };
}

export default function CoupleRoomPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [myCouple, setMyCouple] = useState<CoupleProfileDTO | null>(null);
  const [pendingProposals, setPendingProposals] = useState<CoupleProfileDTO[]>([]);
  const [mutualMatches, setMutualMatches] = useState<MutualMatch[]>([]);
  const [actingId, setActingId] = useState<number | string | null>(null);
  const [error, setError] = useState("");
  const [revealedCouple, setRevealedCouple] = useState<CoupleProfileDTO | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [requestingReveal, setRequestingReveal] = useState(false);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [endingMatch, setEndingMatch] = useState(false);
  const [showReportPanel, setShowReportPanel] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0].value);
  const [reportDescription, setReportDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const selected =
    mutualMatches.find((m) => m.interest.id === selectedId) ?? mutualMatches[0] ?? null;
  const selectedConversationId = selected?.conversationId ?? null;
  const selectedOtherUserId = selected?.otherUserId ?? null;

  // ── Initial load ────────────────────────────────────────────────────
  // `silent` skips the full-page loading placeholder — used by the
  // background poll below so refreshing doesn't blank the screen every
  // few seconds while the user is still browsing/paying inline.
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const couple = await getMyCoupleProfile();
      setMyCouple(couple);

      // Already confirmed from a previous session — straight to the dashboard.
      if (couple.exists && couple.status === "confirmed") {
        router.push(MAIN_DASHBOARD_ROUTE);
        return;
      }

      const [pending, interests, convs] = await Promise.all([
        listPendingCoupleProposals(),
        listMyInterests(),
        listConversations().catch(() => []),
      ]);
      setPendingProposals(pending);

      const mutual = interests.filter((i) => i.contact_unlocked);

      const resolved: MutualMatch[] = await Promise.all(
        mutual.map(async (interest) => {
          const otherProfileId =
            interest.direction === "sent" ? interest.target : interest.initiator;

          let conversationId: string | null = interest.conversation_id ?? null;
          if (!conversationId) {
            try {
              const status = await getInterestStatus(interest.id);
              conversationId = status.conversation_id || null;
            } catch {
              // non-fatal — chat just won't be available yet
            }
          }

          const conv = conversationId
            ? convs.find((c) => c.id === conversationId)
            : undefined;

          // fetchCardById (not the general feed) — the feed excludes anyone
          // the viewer already sent interest to, which would otherwise leave
          // the initiator's own side of the match with a blank/"0%" card.
          const card = await fetchCardById(otherProfileId).catch(() => null);

          return {
            interest,
            otherProfileId,
            conversationId,
            otherUserId: conv?.other_user?.id ?? null,
            card,
          };
        })
      );

      setMutualMatches(resolved);
      setSelectedId((prev) => prev ?? resolved[0]?.interest.id ?? null);
    } catch (err) {
      console.error("Failed to load couple room", err);
      if (!silent) setError("Could not load your matches. Please refresh.");
      setLoading(false);
      return;
    }
    setLoading(false);
  };

  // Passing load(true) as the "chat just unlocked" callback means paying
  // to unlock chat refetches immediately instead of waiting up to
  // STATUS_POLL_MS for the background poll to notice — so the page
  // switches straight into the chat view rather than looking stuck.
  const { renderMatchInterface, matchModals } = useMatchInterface(() => load(true));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Background poll: single timer covering both "waiting for a new
  // mutual match" and "waiting on couple confirmation" — these used to be
  // two independent setInterval loops at the same cadence, which meant
  // every tick fired both loops' requests (5 DB-touching calls, several
  // of them duplicates) at once. One loop, one tick, no duplicate calls.
  useEffect(() => {
    if (revealedCouple) return;
    const iv = setInterval(async () => {
      try {
        const cp = await getMyCoupleProfile();
        setMyCouple(cp);
        if (cp.exists && cp.status === "confirmed") {
          setRevealedCouple(cp);
          return;
        }
        setPendingProposals(await listPendingCoupleProposals());
      } catch (err) {
        console.error("Failed to refresh couple status", err);
      }
      if (mutualMatches.length === 0) await load(true);
    }, STATUS_POLL_MS);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealedCouple, mutualMatches.length]);

  // ── Poll messages for the selected match ────────────────────────────
  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    async function loadMsgs() {
      try {
        const m = await fetchMessages(selectedConversationId as string);
        if (!cancelled) setMessages(m);
      } catch (err) {
        console.error("Failed to load messages", err);
      }
    }
    loadMsgs();
    const iv = setInterval(loadMsgs, MESSAGE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [selectedConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Poll the selected match's interest (reveal-request status) so the
  // partner's request-reveal shows up here without a manual refresh ──
  useEffect(() => {
    const interestId = selected?.interest.id;
    if (!interestId) return;
    let cancelled = false;
    async function pollInterest() {
      try {
        const updated = await getInterestStatus(interestId as number);
        if (!cancelled) {
          setMutualMatches((prev) =>
            prev.map((m) => (m.interest.id === updated.id ? { ...m, interest: updated } : m))
          );
        }
      } catch (err) {
        console.error("Failed to refresh interest status", err);
      }
    }
    const iv = setInterval(pollInterest, STATUS_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, [selected?.interest.id]);

  // ── Actions ─────────────────────────────────────────────────────────
  const handlePropose = async (otherProfileId: number) => {
    setActingId(otherProfileId);
    try {
      const couple = await proposeCouple(otherProfileId);
      setMyCouple(couple);
    } catch (err: any) {
      console.error("Failed to propose", err);
      setError(err?.response?.data?.error || "Could not send the proposal. Please try again.");
    } finally {
      setActingId(null);
    }
  };

  const handleConfirm = async (coupleId: number) => {
    setActingId(coupleId);
    try {
      const couple = await confirmCoupleProposal(coupleId);
      if (couple.status === "confirmed") {
        setRevealedCouple(couple); // show reveal first, then redirect
        return;
      }
      await load();
    } catch (err) {
      console.error("Failed to confirm", err);
      setError("Could not confirm. Please try again.");
    } finally {
      setActingId(null);
    }
  };

  const handleDecline = async (coupleId: number) => {
    setActingId(coupleId);
    try {
      await declineCoupleProposal(coupleId);
      await load();
    } catch (err) {
      console.error("Failed to decline", err);
      setError("Could not decline. Please try again.");
    } finally {
      setActingId(null);
    }
  };

  const handleSend = async () => {
    if (!selectedConversationId || !draft.trim()) return;
    setSending(true);
    try {
      const msg = await sendMessage(selectedConversationId, draft.trim());
      setMessages((prev) => [...prev, msg]);
      setDraft("");
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setSending(false);
    }
  };

  const handleRequestReveal = async () => {
    if (!selected) return;
    setRequestingReveal(true);
    try {
      const updated = await requestProfileReveal(selected.interest.id);
      setMutualMatches((prev) =>
        prev.map((m) => (m.interest.id === updated.id ? { ...m, interest: updated } : m))
      );
    } catch (err) {
      console.error("Failed to request profile reveal", err);
      setError("Could not send the request. Please try again.");
    } finally {
      setRequestingReveal(false);
    }
  };

  const handleEndMatch = async () => {
    if (!selected) return;
    setEndingMatch(true);
    try {
      await endMatch(selected.interest.id);
      setMutualMatches((prev) => prev.filter((m) => m.interest.id !== selected.interest.id));
      setSelectedId(null);
      setConfirmingEnd(false);
    } catch (err) {
      console.error("Failed to end match", err);
      setError("Could not end this match. Please try again.");
    } finally {
      setEndingMatch(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!selectedOtherUserId) return;
    setSubmittingReport(true);
    try {
      await reportUser(selectedOtherUserId, reportReason, reportDescription.trim());
      setReportSent(true);
      setReportDescription("");
    } catch (err) {
      console.error("Failed to submit report", err);
      setError("Could not submit your report. Please try again.");
    } finally {
      setSubmittingReport(false);
    }
  };

  // Couple CTA for a given match, derived from couple + pending state.
  const ctaFor = (otherProfileId: number): { kind: CtaKind; proposalId?: number } => {
    if (myCouple?.exists && myCouple.partner_profile_id === otherProfileId) {
      if (myCouple.status === "pending" && myCouple.am_i_initiator) return { kind: "waiting" };
      if (myCouple.status === "pending" && !myCouple.am_i_initiator)
        return { kind: "respond", proposalId: myCouple.id };
    }
    const inc = pendingProposals.find((p) => p.partner_profile_id === otherProfileId);
    if (inc) return { kind: "respond", proposalId: inc.id };
    if (myCouple?.exists && myCouple.status === "confirmed") return { kind: "blocked" };
    return { kind: "propose" };
  };

  // ── Loading ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <CoupleRoomShell>
        <p style={{ color: "var(--text-muted)" }}>Loading your match…</p>
      </CoupleRoomShell>
    );
  }

  // ── Reveal (shown once, right after confirmation) ───────────────────
  if (revealedCouple) {
    const revealedEmail = revealedCouple.partner_email;

    return (
      <CoupleRoomShell>
        <div
          className="rounded-3xl p-8 border border-white/10 text-center space-y-4"
          style={{ background: "var(--bg-card)" }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto"
            style={{ background: "var(--gold-soft)" }}
          >
            <Sparkles className="w-7 h-7" style={{ color: "var(--gold)" }} />
          </div>
          <h2 className="text-2xl font-black" style={{ color: "var(--gold)" }}>
            You're a Couple!
          </h2>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Here's who you'll be planning your wedding with.
          </p>

          <div className="flex flex-col items-center gap-1 mt-2">
            <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
              {revealedCouple.partner_name || "Your partner"}
            </p>
            {revealedEmail && (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                {revealedEmail}
              </p>
            )}
          </div>

          <button
            onClick={() => router.push(MAIN_DASHBOARD_ROUTE)}
            className="mt-6 px-6 py-3 rounded-xl text-sm font-bold text-white"
            style={{ background: "var(--purple)" }}
          >
            Continue to Wedding Planning
          </button>
        </div>
      </CoupleRoomShell>
    );
  }

  // ── Main: match details + inline chat ───────────────────────────────
  const cta = selected ? ctaFor(selected.otherProfileId) : null;
  const card = selected?.card ?? null;
  const revealed = !!selected?.interest.profile_revealed;
  const disp = anonymizedDisplay(card, revealed);

  return (
    <CoupleRoomShell>
      <div className="space-y-4">
        <div className="rounded-3xl p-6 border border-white/10" style={{ background: "var(--bg-card)" }}>
          <h2 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>
            Couple Room
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Chat here first. Once you're both ready, confirm you're a couple to reveal each other's
            details and unlock wedding planning.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl p-4 border border-red-400/30 bg-red-400/10 text-sm text-red-300">
            {error}
          </div>
        )}

        {mutualMatches.length === 0 ? (
          <div className="space-y-4">
            {renderMatchInterface()}
            {matchModals}
            <IncomingMatchRequestsPanel />
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Match list (anonymous) — only shown when there's more than one */}
            {mutualMatches.length > 1 && (
              <div className="w-full lg:w-56 flex-shrink-0 space-y-2">
                {mutualMatches.map((m) => {
                  const disp = anonymizedDisplay(m.card, m.interest.profile_revealed);
                  const isActive = m.interest.id === selected?.interest.id;
                  return (
                    <button
                      key={m.interest.id}
                      onClick={() => setSelectedId(m.interest.id)}
                      className="w-full text-left p-3 rounded-xl transition-colors"
                      style={{
                        background: isActive ? "var(--purple)" : "var(--bg-input)",
                        color: isActive ? "white" : "var(--text-primary)",
                      }}
                    >
                      <p className="text-sm font-bold">{disp.name}</p>
                      <p className="text-xs opacity-70 truncate mt-0.5">
                        {[disp.ageText, disp.location, disp.profession].filter(Boolean).join(" · ")}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Details + CTA */}
            <div className="w-full lg:w-80 flex-shrink-0 space-y-4">
              <div
                className="rounded-3xl p-5 border border-white/10 space-y-4"
                style={{ background: "var(--bg-card)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0"
                    style={{ background: "var(--purple)" }}
                  >
                    {disp.photo ? (
                      <img
                        src={disp.photo}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Heart className="w-6 h-6 text-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-black truncate" style={{ color: "var(--text-primary)" }}>
                      {disp.name}
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {disp.ageText} · {card?.compatibility ?? 0}% match
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <DetailRow icon={<MapPin className="w-4 h-4" />} text={disp.location} />
                  <DetailRow icon={<Briefcase className="w-4 h-4" />} text={disp.profession} />
                  <DetailRow icon={<GraduationCap className="w-4 h-4" />} text={disp.education} />
                </div>

                {revealed && card?.biography && (
                  <p
                    className="text-xs leading-relaxed italic rounded-xl p-3"
                    style={{ background: "var(--bg-input)", color: "var(--text-muted)" }}
                  >
                    &ldquo;{card.biography}&rdquo;
                  </p>
                )}

                <div
                  className="rounded-xl p-3 flex items-center gap-2 text-[11px]"
                  style={{ background: "var(--bg-input)", color: "var(--text-faint)" }}
                >
                  <Lock className="w-3.5 h-3.5" />
                  {revealed
                    ? "Phone and email stay hidden until you both confirm you're a couple."
                    : "Name, photo and exact details stay hidden until you both request to reveal profiles."}
                </div>
              </div>

              {/* Reveal profile — mutual gate, separate from chat unlock
                  and from "We're a Couple" */}
              <div
                className="rounded-3xl p-5 border border-white/10 space-y-3"
                style={{ background: "var(--bg-card)" }}
              >
                {revealed ? (
                  <p className="text-xs flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
                    <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
                    Profile revealed — you can both see full names, photos and details.
                  </p>
                ) : (
                  <>
                    <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      Reveal full profiles?
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {selected?.interest.partner_reveal_requested
                        ? "They've asked to reveal names, photos and full details. Confirm to reveal for both of you."
                        : selected?.interest.my_reveal_requested
                        ? "You've asked to reveal. Waiting on them to confirm too."
                        : "Both of you need to agree before names, photos and exact details are shown — separate from confirming you're a couple."}
                    </p>
                    {selected?.interest.my_reveal_requested ? (
                      <p
                        className="text-xs font-bold flex items-center gap-2"
                        style={{ color: "var(--gold)" }}
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Waiting on their confirmation
                      </p>
                    ) : (
                      <button
                        onClick={handleRequestReveal}
                        disabled={requestingReveal}
                        className="w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                        style={{ background: "var(--gold)", color: "#1a0f2e" }}
                      >
                        {requestingReveal ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                        {selected?.interest.partner_reveal_requested ? "Confirm Reveal" : "Request to Reveal Profile"}
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* CTA */}
              <div
                className="rounded-3xl p-5 border border-white/10 space-y-3"
                style={{ background: "var(--bg-card)" }}
              >
                {cta?.kind === "propose" && (
                  <>
                    <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      Ready to make it official?
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      Confirm you're a couple to reveal each other's details and open your shared
                      wedding dashboard.
                    </p>
                    <button
                      onClick={() => selected && handlePropose(selected.otherProfileId)}
                      disabled={actingId === selected?.otherProfileId}
                      className="w-full py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      style={{ background: "var(--gold)", color: "#1a0f2e" }}
                    >
                      {actingId === selected?.otherProfileId ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Heart className="w-4 h-4" />
                      )}
                      We're a Couple
                    </button>
                  </>
                )}

                {cta?.kind === "waiting" && (
                  <>
                    <p
                      className="text-sm font-bold flex items-center gap-2"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--gold)" }} />{" "}
                      Waiting on your match
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      You've proposed. As soon as they confirm, details unlock and you'll both move
                      into wedding planning.
                    </p>
                  </>
                )}

                {cta?.kind === "respond" && (
                  <>
                    <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      They want to make it official 💛
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      Confirm back to reveal each other's details and open your shared wedding
                      dashboard.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => cta.proposalId != null && handleConfirm(cta.proposalId)}
                        disabled={actingId === cta.proposalId}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50"
                        style={{ background: "var(--purple)" }}
                      >
                        <Check className="w-3.5 h-3.5" /> Confirm
                      </button>
                      <button
                        onClick={() => cta.proposalId != null && handleDecline(cta.proposalId)}
                        disabled={actingId === cta.proposalId}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Decline
                      </button>
                    </div>
                  </>
                )}

                {cta?.kind === "blocked" && (
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    You're already in a confirmed couple, so you can't start a new one here.
                  </p>
                )}
              </div>

              {/* Not Interested / Report */}
              <div
                className="rounded-3xl p-5 border border-white/10 space-y-3"
                style={{ background: "var(--bg-card)" }}
              >
                {!confirmingEnd ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmingEnd(true)}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
                      style={{ color: "var(--text-muted)", border: "1px solid rgba(255,255,255,0.1)" }}
                    >
                      Not Interested
                    </button>
                    <button
                      onClick={() => {
                        setShowReportPanel((v) => !v);
                        setReportSent(false);
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5"
                      style={{ color: "#f87171", border: "1px solid rgba(248,113,113,0.3)" }}
                    >
                      <Flag className="w-3.5 h-3.5" /> Report
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      This will end the match for both of you. Are you sure?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleEndMatch}
                        disabled={endingMatch}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center justify-center gap-1.5"
                        style={{ background: "#dc2626" }}
                      >
                        {endingMatch && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Yes, Not Interested
                      </button>
                      <button
                        onClick={() => setConfirmingEnd(false)}
                        disabled={endingMatch}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {showReportPanel && (
                  <div
                    className="rounded-2xl p-4 space-y-2.5"
                    style={{ background: "var(--bg-input)" }}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                        Report this person
                      </p>
                      <button onClick={() => setShowReportPanel(false)}>
                        <X className="w-3.5 h-3.5" style={{ color: "var(--text-muted)" }} />
                      </button>
                    </div>

                    {reportSent ? (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Thanks — your report has been sent to our safety team for review.
                      </p>
                    ) : (
                      <>
                        <select
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                          style={{
                            background: "var(--bg-card)",
                            color: "var(--text-primary)",
                            border: "1px solid rgba(255,255,255,0.1)",
                          }}
                        >
                          {REPORT_REASONS.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <textarea
                          value={reportDescription}
                          onChange={(e) => setReportDescription(e.target.value)}
                          placeholder="Add any details that will help our team (optional)"
                          rows={3}
                          className="w-full px-3 py-2 rounded-xl text-xs outline-none resize-none"
                          style={{
                            background: "var(--bg-card)",
                            color: "var(--text-primary)",
                            border: "1px solid rgba(255,255,255,0.1)",
                          }}
                        />
                        <button
                          onClick={handleSubmitReport}
                          disabled={submittingReport}
                          className="w-full py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-50 flex items-center justify-center gap-1.5"
                          style={{ background: "#dc2626" }}
                        >
                          {submittingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Submit Report
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Inline chat */}
            <div
              className="flex-1 flex flex-col rounded-3xl border border-white/10 overflow-hidden"
              style={{ background: "var(--bg-input)" }}
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
                    style={{ background: "var(--purple)" }}
                  >
                    {disp.photo ? (
                      <img
                        src={disp.photo}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Heart className="w-3.5 h-3.5 text-white" />
                    )}
                  </div>
                  <p className="font-bold" style={{ color: "var(--text-primary)" }}>
                    {disp.name}
                  </p>
                </div>
                <span
                  className="text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1"
                  style={{ background: "var(--bg-card)", color: "var(--text-faint)" }}
                >
                  <Lock className="w-3 h-3" /> Contact locked
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-[360px] max-h-[520px]">
                {!selectedConversationId ? (
                  <p className="text-xs text-center mt-8" style={{ color: "var(--text-faint)" }}>
                    Chat is being set up for this match.
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-center mt-8" style={{ color: "var(--text-faint)" }}>
                    Say hello — this is the start of your conversation.
                  </p>
                ) : (
                  messages.map((m) => {
                    const mine =
                      selectedOtherUserId != null && m.sender_id !== selectedOtherUserId;
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div
                          className="max-w-[75%] px-3.5 py-2.5 rounded-2xl text-sm"
                          style={{
                            background: mine ? "var(--purple)" : "var(--bg-card)",
                            color: mine ? "white" : "var(--text-primary)",
                            borderTopRightRadius: mine ? 4 : undefined,
                            borderTopLeftRadius: mine ? undefined : 4,
                          }}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <div className="p-4 border-t border-white/10 flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Type a message…"
                  disabled={!selectedConversationId}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none disabled:opacity-50"
                  style={{
                    background: "var(--bg-card)",
                    color: "var(--text-primary)",
                    border: "1px solid rgba(255,255,255,0.1)",
                  }}
                />
                <button
                  onClick={handleSend}
                  disabled={sending || !draft.trim() || !selectedConversationId}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 flex items-center"
                  style={{ background: "var(--purple)" }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CoupleRoomShell>
  );
}

function DetailRow({ icon, text }: { icon: React.ReactNode; text?: string }) {
  if (!text) return null;
  return (
    <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
      <span style={{ color: "var(--text-faint)" }}>{icon}</span>
      <span className="truncate">{text}</span>
    </div>
  );
}