"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Heart, Mail, Phone, X, Sparkles } from "lucide-react";

import MatchProfileCard from "../MatchProfileCard";
import { useAppState } from "../AppStateContext";
import PaymentGatewayModal from "../PaymentGatewayModal";
import apiInstance from "@/lib/api";

export type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_accepted"
  | "owner_rejected"
  | "photo_payment_pending"
  | "photo_unlocked"
  | "awaiting_mutual_like"
  | "contact_unlocked"
  | "chat_unlocked"
  | "not_interested";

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
  fullName: "Imesha Senanayake",
  age: 28,
  ageRange: "26 - 30",
  province: "Western",
  educationLevel: "Bachelor's Degree",
  profession: "Software Engineer",
  professionCategory: "Information Technology",
  heightRange: "5'4\" - 5'6\"",
  familyValues: "Moderate, family-oriented",
  education: "BSc (Hons) in Computer Science, University of Colombo",
  district: "Colombo",
  religion: "Buddhism",
  interests: ["Travel", "Classical Music", "Cooking", "Reading"],
  compatibility: 88,
  isKycVerified: true,
  biography: "A calm, career-driven professional who loves reading and exploring new places.",
  familyBackground: "Reputed family from Colombo. Father is a retired engineer, Mother is a homemaker.",
  lifestyle: "Balanced mix of traditional family values and modern perspectives.",
  expectations: "Looking for an educated, kind-hearted partner with mutual respect.",
  phone: "+94 77 123 4567",
  email: "imesha.s@example.com",
};

export function useMatchInterface() {
  const { setDialog, triggerNotification } = useAppState();
  const router = useRouter();

  const [profile, setProfile] = useState<MatrimonialProfile | null>(null);
  const targetProfile: MatrimonialProfile = profile || fallbackProfile;

  const [isFullProfileModalOpen, setIsFullProfileModalOpen] = useState(false);
  const [proposalStatus, setProposalStatus] = useState<ProposalStatus>("pending");
  const [isProfileHidden, setIsProfileHidden] = useState(false);
  const [photoUnlocked, setPhotoUnlocked] = useState(false);
  const [contactUnlocked, setContactUnlocked] = useState(false);
  const [chatUnlocked, setChatUnlocked] = useState(false);
  const [showPhotoPayment, setShowPhotoPayment] = useState(false);

  // Timers used to simulate the counterpart's side of the flow (owner
  // accepting the request, then later liking back) until this is wired to
  // real backend events (e.g. push notifications or polling an endpoint
  // like GET /matches/:id/status/). Tracked so they can be cleared on
  // withdraw/unmount instead of firing against stale state.
  const pendingTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearPendingTimers = () => {
    pendingTimers.current.forEach(clearTimeout);
    pendingTimers.current = [];
  };
  useEffect(() => clearPendingTimers, []);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const response = await apiInstance.get("/profiles/");
        const data = response.data;
        if (data && data.length > 0) {
          const p = data[0];
          setProfile({
            id: p.id,
            fullName: p.full_name || "",
            age: p.age || 0,
            ageRange: p.age_range || "",
            province: p.province || "",
            educationLevel: p.education_level || "",
            profession: p.profession || "",
            professionCategory: p.profession_category || "",
            heightRange: p.height_range || "",
            familyValues: p.family_values || "",
            education: p.education || "",
            district: p.district || "",
            religion: p.religion || "",
            interests: p.interests || [],
            compatibility: p.compatibility || 0,
            isKycVerified: p.is_kyc_verified || false,
            biography: p.biography || "",
            familyBackground: p.family_background || "",
            lifestyle: p.lifestyle || "",
            expectations: p.expectations || "",
            phone: p.phone || "",
            email: p.email || "",
          });
        } else {
          throw new Error("No active profiles returned from server.");
        }
      } catch (error) {
        console.warn("Using fallback profile configuration safely:", error);
      }
    }
    fetchProfile();
  }, []);

  const queueValidatedAction = (actionType: string) => {
    switch (actionType) {
      case "NOT_INTERESTED":
        setDialog({
          isOpen: true,
          title: "Skip Match",
          message: "Are you sure you are not interested in this profile? This profile will be removed from your match list.",
          confirmLabel: "Not Interested",
          onConfirm: () => {
            setDialog((prev) => ({ ...prev, isOpen: false }));
            setIsProfileHidden(true);
            setProposalStatus("not_interested");
            triggerNotification("Match Removed", "You skipped this profile.");
          },
        });
        break;

      case "IM_INTERESTED":
        setDialog({
          isOpen: true,
          title: "Send Interest",
          message: "Would you like to send a profile view request to this match?",
          confirmLabel: "Send Request",
          onConfirm: () => {
            setDialog((prev) => ({ ...prev, isOpen: false }));
            setProposalStatus("request_sent");
            triggerNotification("Request Sent", "Waiting for profile owner's response.", "proposal");

            // TODO: replace with a real notification/poll once the backend
            // exposes the counterpart's response (e.g. GET /matches/:id/status/).
            const t = setTimeout(() => {
              setProposalStatus("owner_accepted");
              triggerNotification(
                "Request Accepted",
                `${targetProfile.fullName || "They"} accepted your interest — unlock their photo to continue.`,
                "consent"
              );
            }, 2200);
            pendingTimers.current.push(t);
          },
        });
        break;

      case "WITHDRAW_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Withdraw Interest",
          message: "Withdrawing your interest removes your file from this member's stack. This action cannot be undone.",
          confirmLabel: "Withdraw",
          onConfirm: () => {
            setDialog((prev) => ({ ...prev, isOpen: false }));
            clearPendingTimers();
            setProposalStatus("pending");
            setPhotoUnlocked(false);
            setContactUnlocked(false);
            setChatUnlocked(false);
            triggerNotification("Interest Withdrawn", "Your request has been recalled.");
          },
        });
        break;

      default:
        break;
    }
  };

  const renderMatchInterface = () => {
    if (isProfileHidden) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[420px] text-center animate-in fade-in duration-300">
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#eaa488]/30 animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-2 rounded-full bg-[#a93c49]/5 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#a93c49]/30" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-zinc-800 mb-2">No More Matches, For Now</h2>
          <p className="text-zinc-400 text-sm mb-8 max-w-xs">
            You've reviewed every available profile. New matches are curated daily — check back soon.
          </p>
          <button
            onClick={() => {
              setIsProfileHidden(false);
              setProposalStatus("pending");
              setPhotoUnlocked(false);
              setContactUnlocked(false);
              setChatUnlocked(false);
            }}
            className="px-8 py-3 bg-gradient-to-r from-[#a93c49] to-[#a93c49] text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-[#a93c49]/30 hover:shadow-xl transition-all"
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
        onNotInterested={() => queueValidatedAction("NOT_INTERESTED")}
        onInterested={() => queueValidatedAction("IM_INTERESTED")}
        onWithdraw={() => queueValidatedAction("WITHDRAW_PROPOSAL")}
        onUnlockPhoto={() => setShowPhotoPayment(true)}
        onStartChat={() => router.push("/marriage_seeker/chat")}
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
        onSuccess={() => {
          setPhotoUnlocked(true);
          setProposalStatus("awaiting_mutual_like");
          setShowPhotoPayment(false);
          triggerNotification("Photo Unlocked", "Profile photo is now visible.");

          // Contact details and chat are no longer paid unlocks — they open
          // automatically the moment the match is mutual (the other person
          // also likes back). Simulated here until the real mutual-like
          // event is wired in (e.g. GET /matches/:id/status/ or a push
          // notification when the counterpart accepts).
          const t = setTimeout(() => {
            setContactUnlocked(true);
            setChatUnlocked(true);
            setProposalStatus("contact_unlocked");
            triggerNotification(
              "It's a Match!",
              `${targetProfile.fullName || "They"} liked you back — contact details and chat are now unlocked.`,
              "consent"
            );
          }, 3200);
          pendingTimers.current.push(t);
        }}
      />

      {isFullProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-gradient-to-r from-[#a93c49] to-[#3b1012] rounded-t-3xl sticky top-0 z-10">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wide">Extended Profile</h3>
                <p className="text-[11px] text-white/40 font-medium mt-0.5">
                  Privacy status: <span className="text-[#eaa488] font-bold">{photoUnlocked ? "UNLOCKED" : "PROTECTED"}</span>
                </p>
              </div>
              <button onClick={() => setIsFullProfileModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-white/60 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <h5 className="text-xs font-black text-[#a93c49] uppercase tracking-wider flex items-center gap-2 mb-3">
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
                    Contact details are protected until you're a mutual match — the other member liking you back
                    unlocks this automatically.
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
                className="px-5 py-2.5 bg-[#a93c49] text-white text-sm font-bold rounded-xl shadow hover:bg-[#c65a68] transition-colors"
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
