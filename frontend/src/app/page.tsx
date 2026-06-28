<<<<<<< HEAD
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


=======
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/auth';

// ─── Floating decorative orb ─────────────────────────────────────────────────
function Orb({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`absolute rounded-full blur-3xl pointer-events-none ${className}`} style={style} />;
}

// ─── Animated counter ─────────────────────────────────────────────────────────
function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          let start = 0;
          const duration = 1800;
          const step = target / (duration / 16);
          const timer = setInterval(() => {
            start += step;
            if (start >= target) {
              setCount(target);
              clearInterval(timer);
            } else {
              setCount(Math.floor(start));
            }
          }, 16);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

// ─── Feature card ─────────────────────────────────────────────────────────────
function FeatureCard({
  icon,
  title,
  description,
  delay,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay: number;
}) {
  return (
    <div
      className="group relative rounded-2xl p-8 transition-all duration-500 hover:-translate-y-2 cursor-default"
      style={{
        background: 'rgba(255,255,255,0.72)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(197, 160, 89, 0.25)',
        boxShadow: '0 8px 32px rgba(42, 26, 31, 0.08)',
        animationDelay: `${delay}ms`,
      }}
    >
      {/* Gold accent line */}
      <div
        className="absolute top-0 left-8 right-8 h-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: 'linear-gradient(90deg, transparent, var(--brand-gold), transparent)' }}
      />
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-white text-2xl transition-transform duration-300 group-hover:scale-110"
        style={{ background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-soft))' }}
      >
        {icon}
      </div>
      <h3
        className="text-xl font-bold mb-3"
        style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--color-text)' }}
      >
        {title}
      </h3>
      <p className="leading-relaxed text-sm" style={{ color: 'var(--color-text-muted)' }}>
        {description}
      </p>
    </div>
  );
}

// ─── Step card ────────────────────────────────────────────────────────────────
function StepCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center group">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-black text-white mb-5 transition-transform duration-300 group-hover:scale-110 shadow-lg"
        style={{
          background: 'linear-gradient(135deg, var(--brand-burgundy-deep), var(--brand-burgundy))',
          boxShadow: 'var(--shadow-burgundy-glow)',
          fontFamily: 'var(--font-playfair, serif)',
        }}
      >
        {number}
      </div>
      <h3
        className="text-lg font-bold mb-2"
        style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--color-text)' }}
      >
        {title}
      </h3>
      <p className="text-sm leading-relaxed max-w-xs" style={{ color: 'var(--color-text-muted)' }}>
        {description}
      </p>
    </div>
  );
}

// ─── Main landing page ────────────────────────────────────────────────────────
export default function LandingPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Redirect authenticated users straight to dashboard
  useEffect(() => {
    if (isAuthenticated()) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, router]);

  return (
    <main id="main-content" className="flex flex-col min-h-screen overflow-x-hidden" style={{ background: 'var(--color-background)' }}>
      {/* ─── Navbar ──────────────────────────────────────────────────────────── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 h-16"
        style={{
          background: 'rgba(251, 248, 244, 0.85)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(197, 160, 89, 0.2)',
        }}
      >
        <div className="flex items-center gap-2">
          {/* Logo mark */}
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
            style={{ background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-soft))' }}
          >
            V
          </div>
          <span
            className="text-xl font-bold"
            style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--brand-burgundy)' }}
          >
            Vows &amp; Venues
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors duration-200 hover:bg-black/5"
            style={{ color: 'var(--color-text)' }}
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-soft))' }}
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section
        className="relative flex flex-col items-center justify-center min-h-screen text-center px-6 pt-16 overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #5C0017 0%, #800020 35%, #A33952 65%, #F4EEE5 100%)',
        }}
      >
        {/* Decorative orbs */}
        <Orb className="w-96 h-96 -top-24 -left-24 opacity-30" style={{ background: 'var(--brand-gold)' }} />
        <Orb className="w-72 h-72 top-1/2 -right-20 opacity-20" style={{ background: 'var(--brand-gold-light)' }} />
        <Orb className="w-48 h-48 bottom-20 left-1/4 opacity-15" style={{ background: '#fff' }} />

        {/* Lotus / decorative pattern overlay */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 50%, #C5A059 1px, transparent 1px)`,
            backgroundSize: '48px 48px',
          }}
        />

        {/* Badge */}
        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-8 animate-fade-in"
          style={{
            background: 'rgba(197, 160, 89, 0.2)',
            border: '1px solid rgba(197, 160, 89, 0.4)',
            color: 'var(--brand-gold-light)',
            animation: 'fadeInUp 0.6s ease both',
          }}
        >
          <span>🇱🇰</span>
          <span>Sri Lanka&apos;s Premier Matrimonial Platform</span>
        </div>

        {/* Headline */}
        <h1
          className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight max-w-4xl"
          style={{
            fontFamily: 'var(--font-playfair, serif)',
            animation: 'fadeInUp 0.7s ease 0.1s both',
            textShadow: '0 2px 40px rgba(0,0,0,0.3)',
          }}
        >
          Find Your Perfect
          <br />
          <span style={{ color: 'var(--brand-gold-light)' }}>Match in Sri Lanka</span>
        </h1>

        {/* Subheading */}
        <p
          className="text-lg sm:text-xl md:text-2xl mb-10 max-w-2xl leading-relaxed"
          style={{
            color: 'rgba(255,255,255,0.82)',
            animation: 'fadeInUp 0.7s ease 0.2s both',
          }}
        >
          Intelligent cultural matching, horoscope compatibility, and a safe space to find your life partner — all in one platform.
        </p>

        {/* CTA Buttons */}
        <div
          className="flex flex-col sm:flex-row gap-4 justify-center"
          style={{ animation: 'fadeInUp 0.7s ease 0.3s both' }}
        >
          <Link
            href="/register"
            className="group inline-flex items-center gap-2 px-8 py-4 rounded-2xl text-base font-bold text-white transition-all duration-300 hover:scale-105 hover:shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, var(--brand-gold-deep), var(--brand-gold))',
              boxShadow: 'var(--shadow-gold-glow)',
            }}
          >
            Get Started Free
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl text-base font-semibold transition-all duration-300 hover:scale-105"
            style={{
              background: 'rgba(255,255,255,0.12)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: 'white',
            }}
          >
            Sign In
          </Link>
        </div>

        {/* Scroll indicator */}
        <div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-60"
          style={{ animation: 'fadeInUp 0.7s ease 0.6s both' }}
        >
          <span className="text-xs text-white/70 uppercase tracking-widest">Scroll</span>
          <div
            className="w-5 h-8 rounded-full border border-white/40 flex items-start justify-center p-1"
          >
            <div
              className="w-1 h-2 rounded-full bg-white/70"
              style={{ animation: 'scrollBounce 2s ease-in-out infinite' }}
            />
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full h-16 sm:h-20">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="#FBF8F4" />
          </svg>
        </div>
      </section>

      {/* ─── Stats Bar ───────────────────────────────────────────────────────── */}
      <section className="py-12 px-6" style={{ background: 'var(--color-background)' }}>
        <div
          className="max-w-4xl mx-auto rounded-2xl p-8"
          style={{
            background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-deep))',
            boxShadow: 'var(--shadow-burgundy-glow)',
          }}
        >
          <div className="grid grid-cols-3 gap-4 text-center text-white">
            {[
              { target: 10000, suffix: '+', label: 'Profiles' },
              { target: 2000, suffix: '+', label: 'Matches Made' },
              { target: 98, suffix: '%', label: 'Satisfaction' },
            ].map(({ target, suffix, label }) => (
              <div key={label} className="flex flex-col gap-1">
                <span
                  className="text-3xl sm:text-4xl font-black"
                  style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--brand-gold-light)' }}
                >
                  <AnimatedCounter target={target} suffix={suffix} />
                </span>
                <span className="text-sm text-white/70 font-medium uppercase tracking-wider">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Features Section ─────────────────────────────────────────────────── */}
      <section className="py-20 px-6" style={{ background: 'var(--color-background)' }}>
        <div className="max-w-6xl mx-auto">
          {/* Section header */}
          <div className="text-center mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--brand-gold)' }}>
              Why Vows &amp; Venues
            </p>
            <h2
              className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4"
              style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--color-text)' }}
            >
              Crafted for Sri Lankan Families
            </h2>
            <p className="max-w-xl mx-auto text-base leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              We blend modern technology with deep cultural understanding to help you find a partner who truly fits.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard
              delay={0}
              icon={
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              }
              title="Smart Matching Algorithm"
              description="Our AI-powered engine analyses over 20 compatibility factors — from education and career to personality and values — to surface your most compatible matches."
            />
            <FeatureCard
              delay={100}
              icon={
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              }
              title="Cultural Compatibility"
              description="Deep integration of Sri Lankan traditions — caste, religion, district, and Porondam horoscope matching — so every suggestion respects your family's values."
            />
            <FeatureCard
              delay={200}
              icon={
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              }
              title="Secure &amp; Private"
              description="Your personal details remain private until you choose to share. Profiles are admin-verified, and all communications happen through our encrypted platform."
            />
          </div>
        </div>
      </section>

      {/* ─── How It Works ─────────────────────────────────────────────────────── */}
      <section className="py-20 px-6" style={{ background: 'var(--color-background-alt)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--brand-gold)' }}>
              Simple Process
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold"
              style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--color-text)' }}
            >
              How It Works
            </h2>
          </div>

          {/* Steps with connecting line */}
          <div className="relative">
            <div
              className="hidden md:block absolute top-8 left-1/6 right-1/6 h-0.5"
              style={{ background: 'linear-gradient(90deg, transparent, var(--brand-gold-light), var(--brand-gold-light), transparent)' }}
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <StepCard
                number="1"
                title="Create Your Profile"
                description="Register and fill in your personal, family, religious, and lifestyle details. Add photos and set partner preferences."
              />
              <StepCard
                number="2"
                title="Discover Matches"
                description="Our algorithm surfaces your top matches ranked by compatibility score. View detailed compatibility breakdowns."
              />
              <StepCard
                number="3"
                title="Connect &amp; Meet"
                description="Shortlist profiles, send interest, and chat securely. When you're ready, share contact details and take the next step."
              />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Testimonial / Trust strip ────────────────────────────────────────── */}
      <section className="py-16 px-6" style={{ background: 'var(--color-background)' }}>
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex justify-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <svg key={i} className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'var(--brand-gold)' }}>
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <blockquote
            className="text-xl sm:text-2xl font-medium mb-6 leading-relaxed"
            style={{ fontFamily: 'var(--font-playfair, serif)', color: 'var(--color-text)' }}
          >
            &ldquo;We found each other within two weeks. The compatibility scores were spot-on, and our families couldn&apos;t be happier.&rdquo;
          </blockquote>
          <p className="text-sm font-semibold" style={{ color: 'var(--brand-gold-deep)' }}>
            Malini &amp; Roshan · Colombo
          </p>
        </div>
      </section>

      {/* ─── CTA Section ──────────────────────────────────────────────────────── */}
      <section
        className="py-24 px-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, var(--brand-burgundy-deep) 0%, var(--brand-burgundy) 60%, var(--brand-burgundy-soft) 100%)',
        }}
      >
        <Orb className="w-80 h-80 -top-20 -right-20 opacity-20" style={{ background: 'var(--brand-gold)' }} />
        <Orb className="w-60 h-60 bottom-0 -left-16 opacity-15" style={{ background: 'var(--brand-gold-light)' }} />

        <div className="max-w-2xl mx-auto text-center relative z-10">
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-6"
            style={{ fontFamily: 'var(--font-playfair, serif)' }}
          >
            Your Story Begins Here
          </h2>
          <p className="text-lg mb-10" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Join thousands of Sri Lankan families who have already found meaningful connections on Vows &amp; Venues.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-10 py-4 rounded-2xl text-base font-bold transition-all duration-300 hover:scale-105 hover:shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, var(--brand-gold-deep), var(--brand-gold))',
              color: 'white',
              boxShadow: 'var(--shadow-gold-glow)',
            }}
          >
            Create Your Free Profile
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────────────────── */}
      <footer
        className="py-10 px-6"
        style={{ background: 'var(--brand-burgundy-deep)', borderTop: '1px solid rgba(197,160,89,0.2)' }}
      >
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
              style={{ background: 'rgba(197,160,89,0.25)' }}
            >
              V
            </div>
            <span className="font-bold text-white" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
              Vows &amp; Venues
            </span>
          </div>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.45)' }}>
            © {new Date().getFullYear()} Vows &amp; Venues. All rights reserved.
          </p>
          <div className="flex gap-5">
            {['Privacy Policy', 'Terms', 'Contact'].map((item) => (
              <a
                key={item}
                href="#"
                className="text-xs transition-colors duration-200 hover:opacity-100"
                style={{ color: 'rgba(255,255,255,0.5)' }}
              >
                {item}
              </a>
            ))}
          </div>
        </div>
      </footer>

      {/* ─── Animation keyframes ──────────────────────────────────────────────── */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes scrollBounce {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(8px); }
        }
      `}</style>
    </main>
  );
>>>>>>> origin/feature/dev2-matchmaking
}