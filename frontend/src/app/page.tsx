"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCircle,
  Eye,
  FileText,
  Heart,
  Mail,
  Menu,
  Phone,
  Send,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import FloatingParticles from "../component/FloatingParticles";
import CompatibilityReport from "../component/CompatibilityReport";
import WeddingServicesForm from "../component/WeddingServicesForm";
import MutualConsentFlow from "../component/MutualConsentFlow";
import SendProposalForm from "../component/SendProposalForm";
import StatsCard from "../component/StatsCard";

type ProposalStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "Pending Response"
  | "Waiting for Seeker Approval"
  | "Proposal Sent"
  | "Mutual Interest Confirmed"
  | "Interest Declined"
  | "Expired";

interface MatrimonialProfile {
  id: string;
  fullName: string;
  age: number;
  profession: string;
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

const mockTargetProfile: MatrimonialProfile = {
  id: "profile-aditya-2026",
  fullName: "Aditya R. Sharma",
  age: 28,
  profession: "Senior Software Architect",
  education: "M.Sc. in Computer Science",
  district: "Colombo",
  religion: "Buddhist",
  interests: ["UI Engineering", "Classical Music", "Baking & Culinary Arts", "Hiking"],
  compatibility: 89,
  isKycVerified: true,
  biography:
    "Passionate about building scalable frontends. Value clear conversation, integrity, and shared traditional coordinates.",
  familyBackground: "Suburban background. Father is a retired corporate attorney, Mother is a principal coordinator.",
  lifestyle: "Vegetarian, high fitness-focus, deeply artistic mindset.",
  expectations: "Seeking a partner pursuing career growth who appreciates mutual trust and structured lifestyle goals.",
  phone: "+94 77 123 4567",
  email: "aditya.sharma@vowsvenues.online",
};

const dashboardReportCategories = [
  { name: "Values & Lifestyle", score: 92, icon: "✨" },
  { name: "Family Background", score: 88, icon: "🏡" },
  { name: "Career & Education", score: 85, icon: "💼" },
  { name: "Personal Interests", score: 78, icon: "💖" },
];

export default function Home() {
 const [activeTab, setActiveTab] = useState<
  "dashboard" | "send" | "report" | "family" | "wedding-services"
>("dashboard");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isFullProfileModalOpen, setIsFullProfileModalOpen] = useState(false);
  const [userRole] = useState<"seeker" | "guardian">("seeker");
  const [proposalStatus, setProposalStatus] = useState<ProposalStatus>("pending");
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n1",
      type: "proposal",
      title: "New Match Proposal",
      message: "Aditya Sharma sent a profile review request.",
      timestamp: "10 mins ago",
      read: false,
    },
  ]);
  const [consentStatus, setConsentStatus] = useState({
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

  const triggerNotification = (title: string, message: string, type: "proposal" | "consent" | "alert" = "alert") => {
    setNotifications((prev) => [
      { id: Date.now().toString(), type, title, message, timestamp: "Just now", read: false },
      ...prev,
    ]);
  };

  const closeDialog = () => setDialog((prev) => ({ ...prev, isOpen: false }));

  const queueValidatedAction = (actionType: string) => {
    switch (actionType) {
      case "VIEW_FULL_PROFILE":
        setDialog({
          isOpen: true,
          title: "Profile Access Validation",
          message:
            "Are you sure you want to view the extended background profile? Personal identity metrics, mail logs, and phone directories remain hidden until mutual consent criteria are finalized.",
          confirmLabel: "View Full Profile",
          onConfirm: () => {
            closeDialog();
            setIsFullProfileModalOpen(true);
            triggerNotification("Profile Inspected", "Opened full structural portfolio configuration safely.");
          },
        });
        break;

      case "IM_INTERESTED":
        setDialog({
          isOpen: true,
          title: "Confirmation Required",
          message:
            "Are you sure you are interested in this person? If you proceed, an interest request will be sent. Personal contact information will only be revealed after approval.",
          confirmLabel: "Yes, Proceed",
          onConfirm: () => {
            closeDialog();
            setProposalStatus("Pending Response");
            triggerNotification("Interest Sent", "An interest notification was securely delivered to the matching recipient.", "proposal");
          },
        });
        break;

      case "ACCEPT_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Accept Interest Confirmation",
          message:
            "Accepting this proposal will automatically share your Full Name, Phone Number, and Email with the sender. This establishes a 'Mutual Interest Confirmed' state.",
          confirmLabel: "Accept and Reveal",
          onConfirm: () => {
            closeDialog();
            setProposalStatus("Mutual Interest Confirmed");
            setConsentStatus((prev) => ({ ...prev, youConsented: true, identityRevealed: true }));
            triggerNotification("Mutual Interest Confirmed", "Contact channels unlocked successfully.", "consent");
          },
        });
        break;

      case "REJECT_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Decline Interaction Validation",
          message:
            "Are you sure you want to decline this connection? All cryptographic profile details remain hidden and the pipeline will terminate instantly.",
          confirmLabel: "Decline Request",
          onConfirm: () => {
            closeDialog();
            setProposalStatus("Interest Declined");
            triggerNotification("Proposal Disconnected", "The matching sequence was cleanly terminated.");
          },
        });
        break;

      case "WITHDRAW_PROPOSAL":
        setDialog({
          isOpen: true,
          title: "Withdraw Proposal Validation",
          message:
            "Withdrawing your interest pulls your file entirely from the applicant's stack. This action cannot be undone.",
          confirmLabel: "Withdraw Proposal",
          onConfirm: () => {
            closeDialog();
            setProposalStatus("withdrawn");
            triggerNotification("Proposal Recalled", "Your details have been hidden and extracted.");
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
    if (proposalStatus === "Mutual Interest Confirmed") {
      setConsentStatus((prev) => ({ ...prev, youConsented: true, identityRevealed: true }));
    } else {
      setConsentStatus((prev) => ({ ...prev, youConsented: false, identityRevealed: false }));
    }
  }, [proposalStatus]);

  const displayProfileName = proposalStatus === "Mutual Interest Confirmed" ? mockTargetProfile.fullName : "Hidden Profile";

  const renderMatchInterface = () => (
    <div className="space-y-8 w-full flex flex-col items-stretch animate-in fade-in duration-300">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        <div className="cursor-pointer transition-transform transform hover:scale-[1.01]">
          <StatsCard icon="heart" value={14} label="Mutual Matches" color="maroon" delay={0.05} />
        </div>
        <div className="cursor-pointer transition-transform transform hover:scale-[1.01]">
          <StatsCard icon="users" value={6} label="Pending Proposals" color="gold" delay={0.1} />
        </div>
        <div className="cursor-pointer transition-transform transform hover:scale-[1.01]">
          <StatsCard icon="file-text" value={94} label="Verification Score" color="green" delay={0.15} />
        </div>
      </div>

      <div className="bg-white border border-zinc-200 p-4 rounded-2xl flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></div>
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Proposal Pipeline Status:</span>
          <span className="text-xs font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-50 text-[#4a1225] border border-amber-200">
            {proposalStatus}
          </span>
        </div>
        {proposalStatus !== "pending" && proposalStatus !== "Mutual Interest Confirmed" && (
          <button
            onClick={() => setProposalStatus("pending")}
            className="text-[11px] text-[#4a1225] font-bold uppercase tracking-wider hover:underline"
          >
            Reset Pipeline
          </button>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl shadow-sm overflow-hidden flex flex-col md:flex-row items-stretch">
        <div className="w-full md:w-[280px] bg-gradient-to-br from-[#4a1225] to-[#2d0a16] text-white p-8 flex flex-col justify-between items-center text-center relative shrink-0">
          <div className="w-20 h-20 rounded-full bg-white/10 border border-dashed border-white/20 flex items-center justify-center text-2xl font-black text-[#d4af37]">
            {proposalStatus === "Mutual Interest Confirmed" ? "A" : "?"}
          </div>
          <div className="mt-4">
            <h3 className="text-lg font-black tracking-wide">{displayProfileName}</h3>
            <p className="text-xs text-white/60 font-medium mt-1">{mockTargetProfile.profession}</p>
          </div>
          <div className="mt-6 w-full py-1.5 bg-white/5 border border-white/10 rounded-xl text-[11px] font-bold text-[#d4af37] uppercase tracking-wider">
            ★ KYC Approved Match
          </div>
        </div>

        <div className="flex-1 p-8 flex flex-col justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider">Age Bracket</span>
              <span className="text-sm font-bold text-zinc-800">{mockTargetProfile.age} Years Old</span>
            </div>
            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider">District Location</span>
              <span className="text-sm font-bold text-zinc-800">{mockTargetProfile.district}</span>
            </div>
            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider">Education Credentials</span>
              <span className="text-sm font-bold text-zinc-800">{mockTargetProfile.education}</span>
            </div>
            <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase tracking-wider">Religion / Culture</span>
              <span className="text-sm font-bold text-zinc-800">{mockTargetProfile.religion}</span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-6 gap-4">
            <div className="flex items-center gap-2">
              <div className="text-xs font-black px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
                {mockTargetProfile.compatibility}% Match
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => queueValidatedAction("VIEW_FULL_PROFILE")}
                className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs rounded-xl uppercase tracking-wider transition-all"
              >
                View Full Profile
              </button>
              {(proposalStatus === "pending" || proposalStatus === "withdrawn") && (
                <button
                  onClick={() => queueValidatedAction("IM_INTERESTED")}
                  className="px-5 py-2.5 bg-[#4a1225] hover:bg-[#5c172e] text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow-md transition-all"
                >
                  I'm Interested
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {proposalStatus !== "pending" && proposalStatus !== "Mutual Interest Confirmed" && (
        <div className="bg-amber-50/40 rounded-2xl border border-amber-200 p-6 space-y-3 animate-in fade-in duration-200">
          <div>
            <h4 className="text-xs font-black uppercase text-[#4a1225] tracking-wide">Advance Pipeline Interactions (Simulator)</h4>
            <p className="text-[11px] text-zinc-500 font-medium">Handle validation loops for candidate incoming verification approvals.</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => queueValidatedAction("ACCEPT_PROPOSAL")}
              className="px-3 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow"
            >
              Simulate Recipient Accept
            </button>
            <button
              onClick={() => queueValidatedAction("REJECT_PROPOSAL")}
              className="px-3 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl uppercase tracking-wider shadow"
            >
              Simulate Recipient Decline
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
        {proposalStatus === "Mutual Interest Confirmed" && (
          <div className="lg:col-span-5 w-full animate-in fade-in slide-in-from-right-4 duration-300">
            <MutualConsentFlow
              profileName={displayProfileName}
              status={{ youConsented: true, theyConsented: true, identityRevealed: true }}
              onGiveConsent={() => {}}
              onRevokeConsent={() => queueValidatedAction("WITHDRAW_PROPOSAL")}
              revealedProfile={{
                fullName: "Aditya R. Sharma",
                phone: "+94 77 123 4567",
                email: "aditya.sharma@vowsvenues.online",
                photo: "",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative h-screen w-screen flex bg-[#faf8f6] text-zinc-800 overflow-hidden font-sans select-none">
      <FloatingParticles />

      <aside
        className={`h-full flex flex-col justify-between bg-[#4a1225] text-white flex-shrink-0 border-r border-white/5 relative z-30 shadow-[4px_0_24px_rgba(74,18,37,0.15)] transition-all duration-300 ease-in-out ${
          isSidebarOpen ? "w-[304px] opacity-100" : "w-0 opacity-0 overflow-hidden pointer-events-none border-none"
        }`}
      >
        <div className="flex flex-col h-full justify-between">
          <div>
            <div className="p-7 pt-10 pb-6 flex flex-col justify-center border-b border-white/5">
              <p className="text-[14px] uppercase font-black tracking-widest text-[#d4af37] select-none leading-none">
                Matrimonial Portal
              </p>
              <span className="text-[10px] text-white/50 font-medium mt-1.5 uppercase tracking-wider block">
                Session Scope: <strong className="text-white capitalize">{userRole}</strong>
              </span>
            </div>

            <nav className="p-4 px-5 space-y-2 mt-4">
              
              <button
                onClick={() => setActiveTab("send")}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-[14px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                  activeTab === "send"
                    ? "bg-white text-[#4a1225] shadow-lg font-extrabold scale-[1.01]"
                    : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
              >
                <Send className={`w-[18px] h-[18px] flex-shrink-0 ${activeTab === "send" ? "stroke-[2.5]" : "stroke-[2]"}`} />
                <span>Send a Proposal</span>
              </button>

              <button
                onClick={() => setActiveTab("report")}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-[14px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                  activeTab === "report"
                    ? "bg-white text-[#4a1225] shadow-lg font-extrabold scale-[1.01]"
                    : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
              >
                <FileText className={`w-[18px] h-[18px] flex-shrink-0 ${activeTab === "report" ? "stroke-[2.5]" : "stroke-[2]"}`} />
                <span>Compatibility Analysis</span>
              </button>

              <button
                onClick={() => setActiveTab("dashboard")}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-[14px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                  activeTab === "dashboard"
                    ? "bg-white text-[#4a1225] shadow-lg font-extrabold scale-[1.01]"
                    : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
              >
                <Heart className={`w-[18px] h-[18px] flex-shrink-0 ${activeTab === "dashboard" ? "stroke-[2.5]" : "stroke-[2]"}`} />
                <span>Find Your Match</span>
              </button>

              
              <button
                onClick={() => setActiveTab("family")}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-[14px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                  activeTab === "family"
                    ? "bg-white text-[#4a1225] shadow-lg font-extrabold scale-[1.01]"
                    : "text-white/80 hover:text-white hover:bg-white/5"
                }`}
              >
                <Users className={`w-[18px] h-[18px] flex-shrink-0 ${activeTab === "family" ? "stroke-[2.5]" : "stroke-[2]"}`} />
                <span>Family Portal</span>
              </button>


             <button
                onClick={() => setActiveTab("wedding-services")}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-[14px] font-bold tracking-wide cursor-pointer transition-all duration-200 ${
                activeTab === "wedding-services"
              ? "bg-white text-[#4a1225] shadow-lg font-extrabold scale-[1.01]"
             : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
>
               <Users
                 className={`w-[18px] h-[18px] flex-shrink-0 ${
                  activeTab === "wedding-services"
        ? "stroke-[2.5]"
        : "stroke-[2]"
    }`}
  />
  <span>WeddingServicesform</span>
</button>

              
            </nav>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full bg-[#faf8f6]">
        <header className="w-full h-[88px] px-8 flex items-center justify-between bg-[#4a1225] border-b border-[#d4af37]/20 relative z-40 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-[18px]">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-11 h-11 flex items-center justify-center bg-white/5 border border-white/10 text-white/90 hover:bg-white/10 hover:text-white rounded-xl cursor-pointer transition-all"
            >
              <Menu className="w-5 h-5 stroke-[2]" />
            </button>
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-full border border-[#d4af37]/40 bg-white/5 flex-shrink-0 flex items-center justify-center shadow-md">
                <Heart className="w-4 h-4 text-[#d4af37]" />
              </div>
              <span className="text-[15px] font-black text-white tracking-wider uppercase font-sans select-none">
                Vows & Venues Panel
              </span>
            </div>
          </div>

          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className={`group relative w-11 h-11 flex items-center justify-center rounded-xl border cursor-pointer transition-all duration-300 ${
                isNotificationsOpen
                  ? "bg-white text-[#4a1225] border-[#d4af37]"
                  : "bg-white/10 border-white/10 text-white/90 hover:bg-white/20"
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#d4af37] text-[#4a1225] rounded-full flex items-center justify-center text-[9px] font-black shadow-md">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 top-full mt-3 w-80 bg-white border border-zinc-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
                <div className="p-4 border-b border-zinc-100 flex items-center justify-between bg-zinc-50">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Notifications</span>
                  <span className="text-[10px] bg-[#4a1225] text-[#d4af37] font-bold px-2 py-0.5 rounded-full">
                    {unreadCount} Active
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-zinc-100">
                  {notifications.map((notif) => (
                    <div key={notif.id} className="p-4 flex gap-3 hover:bg-zinc-50">
                      <div className="mt-0.5 flex-shrink-0">
                        {notif.type === "proposal" ? (
                          <Heart className="w-4 h-4 text-[#4a1225]" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-xs font-bold text-zinc-900">{notif.title}</p>
                        <p className="text-[11px] text-zinc-600">{notif.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full h-full p-8 overflow-y-auto flex flex-col items-stretch justify-start gap-8 bg-[#faf8f6]">
          {/* This condition ensures both tabs map perfectly to the match view */}
          {(activeTab === "dashboard" || activeTab === "family") && renderMatchInterface()}

          {activeTab === "send" && (
            <div className="w-full">
              <div className="w-full bg-white rounded-2xl p-8 shadow-sm border border-zinc-200/60">
                <SendProposalForm />
              </div>
            </div>
          )}
           {activeTab === "wedding-services" && (
    <div className="w-full">
      <div className="w-full bg-white rounded-2xl p-8 shadow-sm border border-zinc-200/60">
        <WeddingServicesForm />
      </div>
    </div>
  )}
          {activeTab === "report" && (
            <div className="w-full flex flex-col items-stretch">
              <div className="w-full bg-white rounded-2xl p-8 shadow-sm border border-zinc-200/60 overflow-hidden [&_h2]:text-zinc-900 [&_h3]:text-[#4a1225] [&_span]:text-zinc-700 [&_p]:text-zinc-600 [&_ul_li]:bg-zinc-50 [&_ul_li]:border-zinc-100 [&_ul_li]:text-zinc-800">
                <CompatibilityReport profileName={displayProfileName} overallScore={86} categories={dashboardReportCategories} />
              </div>
            </div>
          )}
        </main>
      </div>

      {dialog.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 text-[#4a1225] border-b pb-3 mb-4">
              <ShieldAlert className="w-5 h-5 shrink-0 text-[#d4af37]" />
              <h4 className="text-sm font-black uppercase tracking-wider text-zinc-900">{dialog.title}</h4>
            </div>
            <p className="text-xs text-zinc-600 font-medium leading-relaxed mb-6">{dialog.message}</p>
            <div className="flex justify-end gap-2 text-xs font-bold uppercase tracking-wider">
              <button onClick={closeDialog} className="px-4 py-2 text-zinc-400 hover:text-zinc-600 transition-colors">
                Cancel
              </button>
              <button onClick={dialog.onConfirm} className="px-5 py-2.5 bg-[#4a1225] text-white rounded-xl shadow hover:bg-[#5c172e] transition-colors">
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {isFullProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-zinc-50 sticky top-0 z-10">
              <div>
                <h3 className="text-base font-black text-zinc-900 uppercase tracking-wide">Extended Profile Records</h3>
                <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                  Mask Configuration Status:{' '}
                  <span className="font-bold text-[#4a1c24]">{proposalStatus === "Mutual Interest Confirmed" ? "UNLOCKED" : "PROTECTED"}</span>
                </p>
              </div>
              <button onClick={() => setIsFullProfileModalOpen(false)} className="p-2 hover:bg-zinc-200 rounded-full text-zinc-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="p-4 rounded-xl bg-gradient-to-r from-amber-50/40 to-white border border-amber-200">
                <h5 className="text-xs font-black text-[#4a1225] uppercase tracking-wider flex items-center gap-2">
                  <Eye className="w-4 h-4" /> Cryptographic Contact Vector Fields
                </h5>
                {proposalStatus === "Mutual Interest Confirmed" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-amber-100 mt-2">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Direct Phone System</span>
                      <p className="text-xs font-mono font-bold text-zinc-800 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" /> {mockTargetProfile.phone}
                      </p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">Electronic Mail System</span>
                      <p className="text-xs font-mono font-bold text-zinc-800 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3.5 h-3.5 text-emerald-600" /> {mockTargetProfile.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-amber-800/80 mt-1 font-medium leading-relaxed">
                    Personal contact handles (Full Name, Phone, and Email address strings) remain securely masked behind algorithmic privacy protection parameters until mutual validation milestones are logged.
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <h6 className="text-xs font-black text-zinc-900 uppercase tracking-wider mb-1">Personal Narrative Statement</h6>
                  <p className="text-xs text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100 font-medium italic">"{mockTargetProfile.biography}"</p>
                </div>
                <div>
                  <h6 className="text-xs font-black text-zinc-900 uppercase tracking-wider mb-1">Family & Structural Background</h6>
                  <p className="text-xs text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100 font-medium">{mockTargetProfile.familyBackground}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h6 className="text-xs font-black text-zinc-900 uppercase tracking-wider mb-1">Lifestyle Preferences</h6>
                    <p className="text-xs text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100 font-medium">{mockTargetProfile.lifestyle}</p>
                  </div>
                  <div>
                    <h6 className="text-xs font-black text-zinc-900 uppercase tracking-wider mb-1">Marriage Expectations</h6>
                    <p className="text-xs text-zinc-600 leading-relaxed bg-zinc-50 p-4 rounded-xl border border-zinc-100 font-medium">{mockTargetProfile.expectations}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-zinc-50 flex justify-end">
              <button
                onClick={() => setIsFullProfileModalOpen(false)}
                className="px-4 py-2 bg-[#4a1225] hover:bg-[#5c172e] text-white text-xs font-bold rounded-xl uppercase tracking-wider shadow transition-colors"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}