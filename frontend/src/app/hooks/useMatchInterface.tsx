"use client";

import React, { useEffect, useState } from "react";
import { Eye, Heart, Mail, Phone, X, Sparkles, Camera } from "lucide-react";

import MatchProfileCard from "../../component/MatchProfileCard";
import { useAppState } from "../context/AppStateContext";
import apiInstance from "@/services/api";

export type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_accepted"
  | "owner_rejected"
  | "photo_payment_pending"
  | "photo_unlocked"
  | "contact_payment_pending"
  | "contact_unlocked"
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

  const [profile, setProfile] = useState<MatrimonialProfile | null>(null);
  const targetProfile: MatrimonialProfile = profile || fallbackProfile;

  const [isFullProfileModalOpen, setIsFullProfileModalOpen] = useState(false);
  const [proposalStatus, setProposalStatus] = useState<ProposalStatus>("pending");
  const [isProfileHidden, setIsProfileHidden] = useState(false);
  const [photoUnlocked, setPhotoUnlocked] = useState(false);
  const [contactUnlocked, setContactUnlocked] = useState(false);
  const [showPhotoPayment, setShowPhotoPayment] = useState(false);
  const [showContactPayment, setShowContactPayment] = useState(false);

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
            setProposalStatus("pending");
            setPhotoUnlocked(false);
            setContactUnlocked(false);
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
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#d4af37]/30 animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-2 rounded-full bg-[#4a1225]/5 flex items-center justify-center">
              <Heart className="w-8 h-8 text-[#4a1225]/30" />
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
            }}
            className="px-8 py-3 bg-gradient-to-r from-[#4a1225] to-[#7d1f3f] text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-[#4a1225]/30 hover:shadow-xl transition-all"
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
        onNotInterested={() => queueValidatedAction("NOT_INTERESTED")}
        onInterested={() => queueValidatedAction("IM_INTERESTED")}
        onWithdraw={() => queueValidatedAction("WITHDRAW_PROPOSAL")}
        onUnlockPhoto={() => setShowPhotoPayment(true)}
        onUnlockContact={() => setShowContactPayment(true)}
        onViewDetails={() => setIsFullProfileModalOpen(true)}
      />
    );
  };

  const matchModals = (
    <>
      {showPhotoPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] animate-in fade-in duration-200">
          <div className="bg-white p-8 rounded-2xl w-[440px] shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center">
                <Camera className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-black text-lg text-zinc-900">Unlock Profile Photo</h3>
                <p className="text-xs text-zinc-400">One-time payment</p>
              </div>
            </div>
            <p className="text-sm text-zinc-500 mb-4">This member approved your request. Pay to reveal their photo.</p>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 mb-6">
              <p className="text-2xl font-black text-amber-900">Rs. 500</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowPhotoPayment(false)} className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">Cancel</button>
              <button
                onClick={() => {
                  setPhotoUnlocked(true);
                  setProposalStatus("photo_unlocked");
                  setShowPhotoPayment(false);
                  triggerNotification("Photo Unlocked", "Profile photo is now visible.");
                }}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white text-sm font-bold rounded-xl shadow hover:bg-green-700 transition-colors"
              >
                Pay Now
              </button>
            </div>
          </div>
        </div>
      )}

      {showContactPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] animate-in fade-in duration-200">
          <div className="bg-white p-8 rounded-2xl w-[440px] shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Phone className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-black text-lg text-zinc-900">Unlock Contact Details</h3>
                <p className="text-xs text-zinc-400">Phone number & email address</p>
              </div>
            </div>
            <p className="text-sm text-zinc-500 mb-4">Gain direct access to this member's contact information.</p>
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 mb-6">
              <p className="text-2xl font-black text-emerald-900">Rs. 1,000</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowContactPayment(false)} className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">Cancel</button>
              <button
                onClick={() => {
                  setContactUnlocked(true);
                  setProposalStatus("contact_unlocked");
                  setShowContactPayment(false);
                  triggerNotification("Contact Unlocked", "Phone and email are now visible.");
                }}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white text-sm font-bold rounded-xl shadow hover:bg-green-700 transition-colors"
              >
                Pay Now
              </button>
            </div>
          </div>
        </div>
      )}

      {isFullProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-gradient-to-r from-[#4a1225] to-[#2d0a16] rounded-t-3xl sticky top-0 z-10">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wide">Extended Profile</h3>
                <p className="text-[11px] text-white/40 font-medium mt-0.5">
                  Privacy status: <span className="text-[#d4af37] font-bold">{photoUnlocked ? "UNLOCKED" : "PROTECTED"}</span>
                </p>
              </div>
              <button onClick={() => setIsFullProfileModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-white/60 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <h5 className="text-xs font-black text-[#4a1225] uppercase tracking-wider flex items-center gap-2 mb-3">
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
                    Contact details are protected until mutual consent and payment milestones are completed.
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
                className="px-5 py-2.5 bg-[#4a1225] text-white text-sm font-bold rounded-xl shadow hover:bg-[#5c172e] transition-colors"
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