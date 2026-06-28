import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import QuickMatchTeaser from "@/components/QuickMatchTeaser";
import HowItWorks from "@/components/HowItWorks";
import Vendors from "@/components/Vendors";
import Features from "@/components/Features";
import Testimonials from "@/components/Testimonials";
import CTABanner from "@/components/CTABanner";
import Footer from "@/components/Footer";
import FloatingParticles from "../component/FloatingParticles";
import FamilyPortal from "../component/FamilyPortal";
import NotificationBell from "../component/NotificationBell";
import UserDashboardBanner from "../component/UserDashboardBanner";
import MatchProfileCard from "../component/MatchProfileCard";
import apiInstance from "@/services/api";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#1a0008]">
      <Navbar />
      <Hero />
      
      {/* Sleek teaser card positioned seamlessly within your scroll map */}
      <QuickMatchTeaser />
      
      <HowItWorks />
      <Vendors />
      <Features />
      <Testimonials />
      <CTABanner />
      <Footer />
    </main>
﻿"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCircle,
  Eye,
  Heart,
  Mail,
  Menu,
  Phone,
  ShieldAlert,
  Users,
  X,
  Sparkles,
  Star,
  MapPin,
  BookOpen,
  Briefcase,
  Ruler,
  ChevronRight,
  Lock,
  Unlock,
  Camera,
  MessageCircle,
} from "lucide-react";



type ProposalStatus =
  | "pending"
  | "request_sent"
  | "owner_accepted"
  | "owner_rejected"
  | "photo_payment_pending"
  | "photo_unlocked"
  | "contact_payment_pending"
  | "contact_unlocked"
  | "not_interested";

interface MatrimonialProfile {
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

interface NotificationItem {
  id: string;
  type: "proposal" | "consent" | "alert";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface DialogConfig {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  confirmLabel: string;
}

interface LoggedInUser {
  fullName: string;
  profileCompletion: number;
  proposalsReceived: number;
  newMatches: number;
  isVerified: boolean;
}

export default function Home() {
  const [profile, setProfile] = useState<MatrimonialProfile | null>(null);
  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser>({
    fullName: "",
    profileCompletion: 0,
    proposalsReceived: 0,
    newMatches: 0,
    isVerified: false,
  });

  // Creative fallback profile if no active match profile is loaded
  const targetProfile: MatrimonialProfile = profile || {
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

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "report" | "family"
  >("dashboard");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isFullProfileModalOpen, setIsFullProfileModalOpen] = useState(false);
  const [proposalStatus, setProposalStatus] = useState<ProposalStatus>("pending");

  const [isProfileHidden, setIsProfileHidden] = useState(false);
  const [photoUnlocked, setPhotoUnlocked] = useState(false);
  const [contactUnlocked, setContactUnlocked] = useState(false);
  const [showPhotoPayment, setShowPhotoPayment] = useState(false);
  const [showContactPayment, setShowContactPayment] = useState(false);
  const [, setOwnerResponse] = useState<"waiting" | "accepted" | "rejected">("waiting");

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n1",
      type: "proposal",
      title: "New Match Proposal",
      message: "Aditya Sharma sent a profile review request.",
      timestamp: "10 mins ago",
      read: false,
    },
    {
      id: "n2",
      type: "consent",
      title: "Mutual Consent Reached",
      message: "You and Priya S. have both consented to reveal identities.",
      timestamp: "1 hour ago",
      read: false,
    },
    {
      id: "n3",
      type: "alert",
      title: "Profile Verified",
      message: "Your KYC verification has been approved.",
      timestamp: "Yesterday",
      read: true,
    },
  ]);

  const [, setConsentStatus] = useState({
    youConsented: false,
    theyConsented: true,
    identityRevealed: false,
  });

  const [dialog, setDialog] = useState<DialogConfig>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    confirmLabel: "",
  });

  const notificationRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    async function fetchData() {
      // ── Fetch match profiles ──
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
          // If response succeeds but is an empty list, trigger mock details explicitly
          throw new Error("No active profiles returned from server.");
        }
      } catch (error) {
        console.error("Using creative default match profile details:", error);
        setProfile({
          id: "demo-1",
          fullName: "Imesha Senanayake",
          age: 29,
          ageRange: "27 - 32",
          province: "Western",
          educationLevel: "Bachelor's Degree",
          profession: "Software Engineer",
          professionCategory: "Information Technology",
          heightRange: "5'4\" - 5'7\"",
          familyValues: "Moderate, family-oriented",
          education: "BSc (Hons) Computer Science, University of Colombo",
          district: "Colombo",
          religion: "Buddhism",
          interests: ["Travel", "Classical Music", "Cooking", "Reading"],
          compatibility: 87,
          isKycVerified: true,
          biography:
            "A calm, career-driven engineer who loves quiet weekends, good books, and the occasional adventure.",
          familyBackground:
            "Close-knit family from Colombo — father is a retired bank manager, mother is a schoolteacher.",
          lifestyle: "Balanced — enjoys both city life and nature retreats.",
          expectations:
            "Looking for a kind, understanding partner who values family and personal growth alike.",
          phone: "+94 77 123 4567",
          email: "imesha.s@example.com",
        });
      }

      // ── Fetch logged-in user's own data ──
      try {
        const meRes = await apiInstance.get("/auth/me/");
        const me = meRes.data;
        setLoggedInUser({
          fullName: me.full_name || me.name || me.username || "User",
          profileCompletion: me.profile_completion ?? 72,
          proposalsReceived: me.proposals_received ?? 3,
          newMatches: me.new_matches ?? 5,
          isVerified: me.is_kyc_verified ?? false,
        });
      } catch {
        setLoggedInUser({
          fullName: "Oshi Perera",
          profileCompletion: 72,
          proposalsReceived: 3,
          newMatches: 5,
          isVerified: false,
        });
      }
    }
    fetchData();
  }, []);

  const triggerNotification = (
    title: string,
    message: string,
    type: "proposal" | "consent" | "alert" = "alert"
  ) => {
    setNotifications((prev) => [
      { id: Date.now().toString(), type, title, message, timestamp: "Just now", read: false },
      ...prev,
    ]);
  };

  const closeDialog = () => setDialog((prev) => ({ ...prev, isOpen: false }));

  const queueValidatedAction = (actionType: string) => {
    switch (actionType) {
      case "NOT_INTERESTED":
        setDialog({
          isOpen: true,
          title: "Skip Match",
          message:
            "Are you sure you are not interested in this profile? This profile will be removed from your match list.",
          confirmLabel: "Not Interested",
          onConfirm: () => {
            closeDialog();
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
            closeDialog();
            setProposalStatus("request_sent");
            triggerNotification(
              "Request Sent",
              "Waiting for profile owner's response.",
              "proposal"
            );
          },
        });
        break;

      case "WITHDRAW_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Withdraw Interest",
          message:
            "Withdrawing your interest removes your file from this member's stack. This action cannot be undone.",
          confirmLabel: "Withdraw",
          onConfirm: () => {
            closeDialog();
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

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (photoUnlocked || contactUnlocked) {
      setConsentStatus({ youConsented: true, theyConsented: true, identityRevealed: true });
    } else {
      setConsentStatus({ youConsented: false, theyConsented: false, identityRevealed: false });
    }
  }, [photoUnlocked, contactUnlocked]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const renderMatchInterface = () => {
    if (isProfileHidden) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[420px] text-center animate-in fade-in duration-300">
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#d4af37]/30 animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-2 rounded-full bg-[#4a1225]/8 flex items-center justify-center">
              <Heart className="w-9 h-9 text-[#4a1225]/30" />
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
              setOwnerResponse("waiting");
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

  const navItems = [
    { key: "dashboard", label: "Find Your Match", icon: Heart },
    { key: "family", label: "Family Portal", icon: Users },
  
  ] as const;

  return (
    <>
      <div className="relative h-screen w-screen flex bg-[#faf8f6] text-zinc-800 overflow-hidden font-sans select-none">
        <FloatingParticles />

        <aside
          className={`h-full flex flex-col justify-between bg-[#4a1225] text-white flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(74,18,37,0.2)] transition-all duration-300 ease-in-out ${
            isSidebarOpen ? "w-[280px] opacity-100" : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
          }`}
        >
          <div className="flex flex-col h-full justify-between overflow-hidden">
            <div>
              <div className="p-7 pt-10 pb-6 border-b border-white/8">
                <p className="text-[13px] uppercase font-black tracking-[0.2em] text-[#d4af37] leading-none">
                  Matrimonial Portal
                </p>
                <p className="text-[10px] text-white/30 font-medium mt-1 tracking-widest uppercase">
                  Vows & Venues
                </p>
              </div>

              <nav className="p-4 space-y-1.5 mt-3">
                {navItems.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setActiveTab(key)}
                    className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[13.5px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                      activeTab === key
                        ? "bg-white text-[#4a1225] shadow-lg"
                        : "text-white/70 hover:text-white hover:bg-white/8"
                    }`}
                  >
                    <Icon className={`w-4.5 h-4.5 flex-shrink-0 ${activeTab === key ? "stroke-[2.5]" : "stroke-2"}`} />
                    <span>{label}</span>
                    {activeTab === key && <ChevronRight className="w-3.5 h-3.5 ml-auto text-[#4a1225]/40" />}
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-5 border-t border-white/8">
              <div className="flex items-center gap-2.5 px-3 py-2.5 bg-white/5 rounded-xl">
                <div className="w-7 h-7 rounded-full bg-[#d4af37]/20 flex items-center justify-center">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#d4af37]" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-white/50">Secured by</p>
                  <p className="text-[11px] font-bold text-[#d4af37]/80">V&V Privacy Shield</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full">
          <header className="w-full h-[72px] px-6 flex items-center justify-between bg-[#4a1225] border-b border-[#d4af37]/15 relative z-40 flex-shrink-0 shadow-sm">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="w-10 h-10 flex items-center justify-center bg-white/8 border border-white/10 text-white/80 hover:bg-white/15 hover:text-white rounded-xl cursor-pointer transition-all"
              >
                <Menu className="w-4.5 h-4.5 stroke-2" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border border-[#d4af37]/40 bg-white/5 flex items-center justify-center">
                  <Heart className="w-4 h-4 text-[#d4af37] fill-[#d4af37]" />
                </div>
                <span className="text-[14px] font-black text-white tracking-widest uppercase">
                  Vows & Venues Panel
                </span>
              </div>
            </div>

            <NotificationBell
              notifications={notifications}
              isOpen={isNotificationsOpen}
              setIsOpen={setIsNotificationsOpen}
              markAllAsRead={markAllAsRead}
              unreadCount={unreadCount}
              dropdownRef={notificationRef}
            />
          </header>

          <div className="px-8 py-3 bg-white border-b border-zinc-100 flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-zinc-300">You are in</span>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#4a1225]">
              {activeTab === "dashboard" ? "Find Your Match" : activeTab === "family" ? "Family Portal" : ""}
            </span>
          </div>

          <main className="flex-1 w-full h-full p-6 lg:p-8 overflow-y-auto flex flex-col items-stretch gap-6 bg-[#faf8f6]">
            {activeTab === "dashboard" && (
              <>
                <UserDashboardBanner
                  userName={loggedInUser.fullName}
                  profileCompletion={loggedInUser.profileCompletion}
                  proposalsReceived={loggedInUser.proposalsReceived}
                  newMatches={loggedInUser.newMatches}
                  isVerified={loggedInUser.isVerified}
                />
                {renderMatchInterface()}
              </>
            )}

            {activeTab === "family" && (
              <FamilyPortal
                renderMatchInterface={renderMatchInterface}
                onProposalSent={(data) => {
                  triggerNotification(
                    "Proposal Dispatched",
                    `Family proposal sent to profile: ${data.receiverName}`,
                    "proposal"
                  );
                }}
              />
            )}
          </main>
        </div>
      </div>

      {dialog.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#4a1225]/8 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-[#4a1225]" />
              </div>
              <h4 className="text-sm font-black uppercase tracking-wider text-zinc-900">{dialog.title}</h4>
            </div>
            <p className="text-sm text-zinc-500 font-medium leading-relaxed mb-6">{dialog.message}</p>
            <div className="flex gap-2">
              <button
                onClick={closeDialog}
                className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={dialog.onConfirm}
                className="flex-1 px-4 py-2.5 bg-[#4a1225] text-white text-sm font-bold rounded-xl shadow hover:bg-[#5c172e] transition-colors"
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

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
'use client';


import { useState } from "react";


import AdminDashboard from "@/components/AdminDashboard";
import BookingFlow from "@/components/BookingFlow";
import NavigationMenu, { ViewType } from "@/components/NavigationMenu";
import ReportsPanel from "@/components/ReportsPanel";
import PaymentConfirmation from "@/components/PaymentConfirmation";
import WeddingServicesForm from "@/components/WeddingServicesForm";



export default function Home(){


const [currentView,setCurrentView] = useState<ViewType>('admin');


const [bookingData,setBookingData] = useState<any>(null);



const handleNavigate = (view:ViewType)=>{

setCurrentView(view);

};



const renderView = ()=>{


switch(currentView){



case "admin":

return (

<AdminDashboard

onNavigate={handleNavigate}

/>

);



case "booking":

return (

<BookingFlow

onComplete={()=>setCurrentView("payment")}

setBookingData={setBookingData}

/>

);



case "payment":

return (

<PaymentConfirmation

onNavigate={handleNavigate}

bookingData={bookingData}

/>

);



case "reports":

return (

<ReportsPanel

onNavigate={handleNavigate}

/>

);



case "wedding-form":

return (

<div className="min-h-screen bg-gray-50 py-10">

<div className="max-w-5xl mx-auto px-5">

<WeddingServicesForm
onComplete={()=>setCurrentView("admin")}
/>

</div>

</div>

);


default:

return (

<AdminDashboard

onNavigate={handleNavigate}

/>

);


}



};



return (

<>


<NavigationMenu

currentView={currentView}

onNavigate={handleNavigate}

/>



{renderView()}



</>


);


}