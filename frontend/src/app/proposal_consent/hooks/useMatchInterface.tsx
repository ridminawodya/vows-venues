// FULL REPLACEMENT — proposal_consent/marriage_seeker/useMatchInterface.ts
//
// Change vs previous: after a match, "Start Chat" now sends the user to the
// Couple Room (which loads the mutual match + inline chat itself), instead of
// the standalone /chat page. The old `conversationId` state is removed since
// nothing reads it anymore.
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Eye, Heart, Mail, Phone, X, Sparkles } from "lucide-react";

import MatchProfileCard from "../MatchProfileCard";
import { useAppState } from "../AppStateContext";
import PaymentGatewayModal from "../PaymentGatewayModal";
import {
  fetchCards,
  fetchCardById,
  sendInterest,
  listMyInterests,
  getInterestStatus,
  withdrawInterest,
  unlockPhoto,
  MatchCard,
  MatchInterestDTO,
} from "../marriage_seeker/lib/matchApi";

// Post-match destination. Must match the prefix your couple-room / chat routes
// use. If `proposal_consent` is a route GROUP (folder is `(proposal_consent)`),
// drop the prefix here and in the couple room to `/marriage_seeker/couple-room`.
const COUPLE_ROOM_ROUTE = "/proposal_consent/marriage_seeker/couple-room";

export type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_rejected"
  | "contact_unlocked";

export interface MatrimonialProfile {
  id: string | number;
  fullName: string;
  age: number;
  ageRange: string;
  province: string;
  educationLevel: string;
  profession: string;
  professionCategory: string;
  heightRange: string;
  familyValues: string;
  education: string;
  district: string;
  religion: string;
  interests: string[];
  compatibility: number;
  compatibilityBreakdown: Record<string, number> | { dealbreaker_failed: true } | null;
  isKycVerified: boolean;
  biography: string;
  familyBackground: string;
  lifestyle: string;
  expectations: string;
  phone: string;
  email: string;
}

const fallbackProfile: MatrimonialProfile = {
  id: "fallback-match",
  fullName: "No candidates available",
  age: 0,
  ageRange: "",
  province: "",
  educationLevel: "",
  profession: "",
  professionCategory: "",
  heightRange: "",
  familyValues: "",
  education: "",
  district: "",
  religion: "",
  interests: [],
  compatibility: 0,
  compatibilityBreakdown: null,
  isKycVerified: false,
  biography: "",
  familyBackground: "",
  lifestyle: "",
  expectations: "",
  phone: "",
  email: "",
};

function cardToProfile(c: MatchCard): MatrimonialProfile {
  return {
    id: c.id,
    fullName: c.full_name,
    age: c.age,
    ageRange: c.age_range,
    province: c.province,
    educationLevel: c.education_level,
    profession: c.profession,
    professionCategory: c.profession_category,
    heightRange: c.height_range,
    familyValues: c.family_background,
    education: c.education_level,
    district: c.district,
    religion: c.religion,
    interests: c.interests || [],
    compatibility: c.compatibility,
    compatibilityBreakdown: c.compatibility_breakdown,
    isKycVerified: c.is_kyc_verified,
    biography: c.biography,
    familyBackground: c.family_background,
    lifestyle: "",
    expectations: c.expectations,
    phone: c.phone || "",
    email: c.email || "",
  };
}

function mapStatus(interest: MatchInterestDTO): ProposalStatus {
  if (interest.status === "declined") return "owner_rejected";
  if (interest.status === "withdrawn") return "pending";
  if (interest.contact_unlocked) return "contact_unlocked";
  return "request_sent";
}

const POLL_INTERVAL_MS = 4000;

export function useMatchInterface(onChatUnlocked?: () => void) {
  const { setDialog, triggerNotification } = useAppState();
  const router = useRouter();

  const [card, setCard] = useState<MatchCard | null>(null);
  const targetProfile: MatrimonialProfile = card ? cardToProfile(card) : fallbackProfile;

  // Distinguishes "still fetching the feed" from "fetched it, there's
  // nothing there" — without this, a genuinely empty feed (no Profile row
  // yet, or no opposite-gender verified candidates) rendered the same
  // fallback-data card as a real match, just with every field blank, and
  // its buttons looked clickable but silently did nothing (sendInterest
  // guards on `card` being non-null).
  const [feedLoaded, setFeedLoaded] = useState(false);

  const [interest, setInterest] = useState<MatchInterestDTO | null>(null);
  const [isFullProfileModalOpen, setIsFullProfileModalOpen] = useState(false);
  const [isProfileHidden, setIsProfileHidden] = useState(false);
  const [showPhotoPayment, setShowPhotoPayment] = useState(false);
  // True once the target has paired up with someone else after we sent
  // interest but before we paid — the interest is already withdrawn
  // server-side at that point, but we hold on the "match no longer
  // available" state and let the person explicitly ask for a new one,
  // instead of silently swapping the card out from under them.
  const [matchUnavailable, setMatchUnavailable] = useState(false);

  const proposalStatus: ProposalStatus = interest ? mapStatus(interest) : "pending";
  const photoUnlocked = !!interest?.photo_unlocked;
  const contactUnlocked = !!interest?.contact_unlocked;
  const chatUnlocked = contactUnlocked; // same condition — kept as two flags for MatchProfileCard's existing prop shape

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };
  useEffect(() => stopPolling, []);

  // Only outside event left to watch for once interest is sent: the target
  // declining before the initiator pays. Payment (and the chat it unlocks)
  // is entirely under the initiator's own control, so nothing else here is
  // driven by polling.
  const startPolling = (interestId: number) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const updated = await getInterestStatus(interestId);
        setInterest(updated);
        if (updated.status === "declined") {
          triggerNotification("Request Declined", "This member declined your request.");
          stopPolling();
        }
      } catch (err) {
        console.error("Failed to poll match interest status", err);
      }
    }, POLL_INTERVAL_MS);
  };

  useEffect(() => {
    async function load() {
      try {
        // The general feed excludes anyone you've already sent a
        // MatchInterest to, so it can't be used to "resume" that person —
        // check for an outstanding (non-terminal) sent interest FIRST and,
        // if one exists, keep showing THAT specific candidate's real
        // details and status. Otherwise every reload would silently swap
        // in a brand new stranger while an old request just sits unpaid.
        const interests = await listMyInterests();
        const outstanding = interests
          .filter((i) => i.direction === "sent" && !["declined", "withdrawn"].includes(i.status))
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

        if (outstanding) {
          setInterest(outstanding);
          const targetId = outstanding.target;
          const resumedCard = await fetchCardById(targetId).catch(() => null);
          if (resumedCard) setCard(resumedCard);
          if (!outstanding.contact_unlocked) startPolling(outstanding.id);
          return;
        }

        const cards = await fetchCards();
        if (cards.length > 0) {
          setCard(cards[0]);
        }
      } catch (err) {
        console.warn("Failed to load match feed:", err);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const queueValidatedAction = (actionType: string) => {
    switch (actionType) {
      case "UNLOCK_PROFILE":
        // Sends interest immediately (no confirm dialog — the card's own
        // copy already explains what this does) and, once sent, opens the
        // paid photo/chat unlock modal right away so the person continues
        // straight through the flow instead of landing on a second screen.
        (async () => {
          if (!card) return;
          try {
            const created = await sendInterest(card.id);
            setInterest(created);
            startPolling(created.id);
            setShowPhotoPayment(true);
          } catch (err) {
            console.error("Failed to send interest", err);
            triggerNotification("Error", "Could not send your request. Please try again.");
          }
        })();
        break;

      case "WITHDRAW_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Withdraw Interest",
          message: "Withdrawing your interest removes your file from this member's stack. This action cannot be undone.",
          confirmLabel: "Withdraw",
          onConfirm: async () => {
            setDialog((prev) => ({ ...prev, isOpen: false }));
            stopPolling();
            if (interest) {
              try {
                await withdrawInterest(interest.id);
              } catch (err) {
                console.error("Failed to withdraw interest", err);
              }
            }
            setInterest(null);
            triggerNotification("Interest Withdrawn", "Your request has been recalled.");
          },
        });
        break;

      default:
        break;
    }
  };

  const handleFindNewMatch = async () => {
    setMatchUnavailable(false);
    setCard(null);
    try {
      const cards = await fetchCards();
      if (cards.length > 0) {
        setCard(cards[0]);
      } else {
        setIsProfileHidden(true);
      }
    } catch (err) {
      console.warn("Failed to load next candidate:", err);
    }
  };

  const renderMatchInterface = () => {
    if (matchUnavailable) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[420px] text-center animate-in fade-in duration-300">
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-2 rounded-full bg-[#651D32]/5 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#651D32]/40" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-zinc-800 mb-2">Match No Longer Available</h2>
          <p className="text-zinc-500 text-sm mb-8 max-w-xs">
            This member has paired up with someone else in the meantime.
          </p>
          <button
            onClick={handleFindNewMatch}
            className="px-8 py-3 bg-gradient-to-r from-[#7A2740] to-[#651D32] text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-[#651D32]/30 hover:shadow-xl transition-all"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Find New Match
            </span>
          </button>
        </div>
      );
    }

    if (isProfileHidden) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[420px] text-center animate-in fade-in duration-300">
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#651D32]/40 animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-2 rounded-full bg-[#651D32]/5 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#651D32]/40" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-zinc-800 mb-2">No More Matches, For Now</h2>
          <p className="text-zinc-500 text-sm mb-8 max-w-xs">
            You've reviewed every available profile. New matches are curated daily — check back soon.
          </p>
          <button
            onClick={() => {
              setIsProfileHidden(false);
              setInterest(null);
            }}
            className="px-8 py-3 bg-gradient-to-r from-[#7A2740] to-[#651D32] text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-[#651D32]/30 hover:shadow-xl transition-all"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Find New Matches
            </span>
          </button>
        </div>
      );
    }

    return (
      <MatchProfileCard
        profile={targetProfile}
        proposalStatus={proposalStatus}
        photoUnlocked={photoUnlocked}
        contactUnlocked={contactUnlocked}
        chatUnlocked={chatUnlocked}
        onUnlockProfile={() => queueValidatedAction("UNLOCK_PROFILE")}
        onWithdraw={() => queueValidatedAction("WITHDRAW_PROPOSAL")}
        onUnlockPhoto={() => setShowPhotoPayment(true)}
        onStartChat={() => (onChatUnlocked ? onChatUnlocked() : router.push(COUPLE_ROOM_ROUTE))}
        onViewDetails={() => setIsFullProfileModalOpen(true)}
      />
    );
  };

  const matchModals = (
    <>
      <PaymentGatewayModal
        open={showPhotoPayment}
        title="Unlock Profile Photo"
        subtitle="One-time payment"
        amountLabel="Rs. 500"
        onCancel={() => setShowPhotoPayment(false)}
        onSuccess={async () => {
          if (!interest) {
            setShowPhotoPayment(false);
            return;
          }
          try {
            const updated = await unlockPhoto(interest.id);
            stopPolling();
            setInterest(updated);
            setShowPhotoPayment(false);
            triggerNotification(
              "Chat Unlocked",
              "You can now chat with this member. Their name and contact details stay hidden until you both confirm you're a couple.",
              "consent"
            );
            // Let the caller (Couple Room) refetch immediately instead of
            // waiting on its own poll interval, so chat appears right away.
            onChatUnlocked?.();
          } catch (err) {
            console.error("Failed to unlock photo", err);
            setShowPhotoPayment(false);
            const message =
              (axios.isAxiosError(err) && (err.response?.data as { error?: string } | undefined)?.error) ||
              "Could not unlock the photo. Please try again.";

            if (message === "One of you is already exclusively matched with someone else") {
              // The target paired up with someone else after we sent this
              // interest — it's a dead end, so withdraw it (still automatic,
              // there's nothing to keep) but stop short of picking a new
              // candidate ourselves; show "match no longer available" and
              // let the person explicitly ask for a new one instead of the
              // card silently changing under them.
              stopPolling();
              try {
                await withdrawInterest(interest.id);
              } catch (withdrawErr) {
                console.error("Failed to auto-withdraw stale interest", withdrawErr);
              }
              setInterest(null);
              setMatchUnavailable(true);
              triggerNotification(
                "Match No Longer Available",
                "This member has matched with someone else."
              );
              return;
            }

            triggerNotification("Payment Failed", message);
          }
        }}
      />

      {isFullProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-gradient-to-r from-[#651D32] to-[#4E1626] rounded-t-3xl sticky top-0 z-10">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wide">Extended Profile</h3>
                <p className="text-[11px] text-white/60 font-medium mt-0.5">
                  Privacy status: <span className="text-[#ffe1ee] font-bold">{photoUnlocked ? "UNLOCKED" : "PROTECTED"}</span>
                </p>
              </div>
              <button onClick={() => setIsFullProfileModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-white/70 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <h5 className="text-xs font-black text-[#651D32] uppercase tracking-wider flex items-center gap-2 mb-3">
                  <Eye className="w-4 h-4" /> Contact Information
                </h5>
                {contactUnlocked ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-emerald-600" />
                      <p className="text-sm font-mono font-bold text-zinc-800">{targetProfile.phone}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-emerald-600" />
                      <p className="text-sm font-mono font-bold text-zinc-800">{targetProfile.email}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-amber-700 font-medium">
                    Contact details are protected until you unlock the photo &amp; chat fee (Rs. 500) — no need to
                    wait on the other member, this is entirely under your control.
                  </p>
                )}
              </div>

              <div>
                <h6 className="text-xs font-black text-zinc-800 uppercase tracking-wider mb-2">About Me</h6>
                <p className="text-sm text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100 italic">
                  "{targetProfile.biography || "No biography provided yet."}"
                </p>
              </div>

              <div>
                <h6 className="text-xs font-black text-zinc-800 uppercase tracking-wider mb-2">Family Background</h6>
                <p className="text-sm text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                  {targetProfile.familyBackground || "Not provided."}
                </p>
              </div>
            </div>

            <div className="p-4 border-t flex justify-end">
              <button
                onClick={() => setIsFullProfileModalOpen(false)}
                className="px-5 py-2.5 bg-[#651D32] text-white text-sm font-bold rounded-xl shadow hover:bg-[#4E1626] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return { renderMatchInterface, matchModals, targetProfile, proposalStatus };
}