"use client";

import React, { useEffect, useState } from "react";
import {
  Send,
  Inbox,
  CheckCircle2,
  XCircle,
  Clock,
  CreditCard,
  Eye,
  UserCog,
  UserCheck,
} from "lucide-react";
import { useAppState } from "./AppStateContext";
import apiInstance from "@/lib/api";
import PaymentGatewayModal from "./PaymentGatewayModal";
import {
  DEMO_ACCOUNTS,
  getActiveDemoEmail,
  setActiveDemoEmail,
  getOtherAccounts,
  getDisplayName,
  cacheDisplayName,
  getIncomingRequests,
  getOutgoingRequests,
  sendRequest,
  acceptRequest,
  declineRequest,
  payForRequest,
  subscribeToRequestChanges,
  type ProfileViewRequest,
} from "./profileRequestStore";

interface ProfileRequestsPanelProps {
  /** Real logged-in user's email, if already known by the parent page (e.g. from /auth/me/). */
  currentUserEmail?: string;
  /** Real logged-in user's display name, if already known by the parent page. */
  currentUserName?: string;
}

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-violet-50 text-[#a93c49] border-violet-200",
  declined: "bg-rose-50 text-rose-700 border-rose-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const statusLabel: Record<string, string> = {
  pending: "Awaiting response",
  accepted: "Accepted — payment required",
  declined: "Declined",
  paid: "Paid — profile unlocked",
};

export default function ProfileRequestsPanel({ currentUserEmail, currentUserName }: ProfileRequestsPanelProps) {
  const { triggerNotification } = useAppState();

  // If the parent page already resolved the real logged-in user (e.g. via
  // /auth/me/), we use that identity directly and never show the demo
  // account switcher. Otherwise we try to resolve it ourselves, and only
  // fall back to the manual switcher if no real session can be found.
  const [realEmail, setRealEmail] = useState<string | null>(currentUserEmail || null);
  const [resolvingIdentity, setResolvingIdentity] = useState(!currentUserEmail);
  const [activeEmail, setActiveEmailState] = useState(currentUserEmail || getActiveDemoEmail());
  const [incoming, setIncoming] = useState<ProfileViewRequest[]>([]);
  const [outgoing, setOutgoing] = useState<ProfileViewRequest[]>([]);
  const [message, setMessage] = useState("Hi, I'd like to view your profile.");
  const [payingId, setPayingId] = useState<string | null>(null);

  const isRealIdentity = !!realEmail;

  const refresh = (email = activeEmail) => {
    setIncoming(getIncomingRequests(email));
    setOutgoing(getOutgoingRequests(email));
  };

  // Cache/apply the identity passed down from the parent page.
  useEffect(() => {
    if (!currentUserEmail) return;
    setRealEmail(currentUserEmail);
    setActiveEmailState(currentUserEmail);
    setActiveDemoEmail(currentUserEmail);
    if (currentUserName) cacheDisplayName(currentUserEmail, currentUserName);
    setResolvingIdentity(false);
  }, [currentUserEmail, currentUserName]);

  // If the parent didn't already resolve identity, try ourselves so this
  // panel works whether or not the host page fetched /auth/me/.
  useEffect(() => {
    if (currentUserEmail) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiInstance.get("/auth/me/");
        const me = res.data;
        const email: string | undefined = me?.email;
        const name: string | undefined = me?.full_name || me?.name || me?.username;
        if (!cancelled && email) {
          setRealEmail(email);
          setActiveEmailState(email);
          setActiveDemoEmail(email);
          if (name) cacheDisplayName(email, name);
        }
      } catch (error) {
        console.warn("Could not resolve logged-in identity from /auth/me/, using demo switcher.", error);
      } finally {
        if (!cancelled) setResolvingIdentity(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refresh(activeEmail);
    const unsubscribe = subscribeToRequestChanges(() => refresh());
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEmail]);

  const others = getOtherAccounts(activeEmail);
  const otherAccount = others[0];

  const handleSwitchAccount = (email: string) => {
    setActiveDemoEmail(email);
    setActiveEmailState(email);
    refresh(email);
  };

  const handleSend = () => {
    if (!otherAccount) return;
    sendRequest(activeEmail, otherAccount.email, message);
    triggerNotification("Request Sent", `Profile view request sent to ${otherDisplayName}.`, "proposal");
    refresh();
  };

  const handleAccept = (r: ProfileViewRequest) => {
    acceptRequest(r.id);
    triggerNotification("Request Accepted", `${r.fromName} can now pay to view your profile.`, "consent");
    refresh();
  };

  const handleDecline = (r: ProfileViewRequest) => {
    declineRequest(r.id);
    triggerNotification("Request Declined", `You declined ${r.fromName}'s request.`, "alert");
    refresh();
  };

  const handlePay = (r: ProfileViewRequest) => {
    setPayingId(r.id);
  };

  const confirmPayment = () => {
    const r = outgoing.find((x) => x.id === payingId);
    if (!r) return;
    payForRequest(r.id);
    setPayingId(null);
    triggerNotification("Payment Successful", `${r.toName}'s profile is now unlocked.`, "consent");
    refresh();
    // Best-effort — records the payment for revenue/reporting purposes.
    // The unlock itself is already granted above via payForRequest, so a
    // failure here shouldn't block or roll back the couple's experience.
    apiInstance.post("/payments/record-profile-unlock/").catch(() => {});
  };

  const activeDisplayName = getDisplayName(activeEmail);
  const otherDisplayName = otherAccount ? getDisplayName(otherAccount.email) : "";

  if (resolvingIdentity) {
    return (
      <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm p-6 text-sm font-medium text-zinc-400">
        Checking your session…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isRealIdentity ? (
        <div className="flex flex-wrap items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <UserCheck className="w-4 h-4" /> Logged in as {activeDisplayName}
          </div>
          <span className="text-[11px] text-zinc-400 ml-auto">{activeEmail}</span>
        </div>
      ) : (
        /* Fallback account switcher — only shown if a real session couldn't
            be resolved from /auth/me/, e.g. when previewing without a backend. */
        <div className="flex flex-wrap items-center gap-3 bg-[#a93c49]/5 border border-[#a93c49]/10 rounded-2xl px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#a93c49]">
            <UserCog className="w-4 h-4" /> Preview: viewing as
          </div>
          <div className="flex items-center gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                onClick={() => handleSwitchAccount(acc.email)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  acc.email === activeEmail
                    ? "bg-[#a93c49] text-white shadow"
                    : "bg-white text-zinc-500 border border-zinc-200 hover:text-[#a93c49]"
                }`}
              >
                {getDisplayName(acc.email)}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-400 ml-auto">{activeEmail}</span>
        </div>
      )}

      {/* Send a request */}
      {otherAccount && (
        <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#a93c49]/6 to-transparent px-6 py-5 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#a93c49]/8 flex items-center justify-center">
                <Send className="w-5 h-5 text-[#a93c49]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">
                  Request to view {otherDisplayName}'s profile
                </h3>
                <p className="text-xs text-zinc-400 font-medium mt-0.5">
                  They'll see this in their dashboard and can accept or decline.
                </p>
              </div>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-700 focus:outline-none focus:border-[#a93c49] focus:ring-2 focus:ring-[#a93c49]/10 transition-all resize-none"
            />
            <button
              onClick={handleSend}
              className="px-5 py-2.5 bg-gradient-to-r from-[#a93c49] to-[#a93c49] text-white text-sm font-bold rounded-xl shadow hover:shadow-lg hover:shadow-[#a93c49]/25 transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Send Request
            </button>
          </div>
        </div>
      )}

      {/* Incoming requests */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center gap-3">
          <Inbox className="w-4 h-4 text-[#a93c49]" />
          <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">
            Incoming Requests {incoming.length > 0 && `(${incoming.length})`}
          </h3>
        </div>
        <div className="p-6 space-y-3">
          {incoming.length === 0 && (
            <p className="text-sm text-zinc-400 font-medium">No one has requested to view your profile yet.</p>
          )}
          {incoming.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 bg-zinc-50 border border-zinc-100 rounded-2xl px-5 py-4">
              <div>
                <p className="text-sm font-bold text-zinc-800">{r.fromName}</p>
                <p className="text-xs text-zinc-500 mt-0.5">"{r.message}"</p>
                <span className={`inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusStyles[r.status]}`}>
                  {statusLabel[r.status]}
                </span>
              </div>
              {r.status === "pending" && (
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => handleAccept(r)} className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button onClick={() => handleDecline(r)} className="px-4 py-2 bg-white border border-zinc-200 text-zinc-500 text-xs font-bold rounded-xl hover:bg-zinc-50 transition-colors flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              )}
              {r.status === "paid" && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 flex-shrink-0">
                  <Eye className="w-3.5 h-3.5" /> They've paid &amp; unlocked your profile
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Outgoing requests */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center gap-3">
          <Clock className="w-4 h-4 text-[#a93c49]" />
          <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">
            Your Sent Requests {outgoing.length > 0 && `(${outgoing.length})`}
          </h3>
        </div>
        <div className="p-6 space-y-3">
          {outgoing.length === 0 && (
            <p className="text-sm text-zinc-400 font-medium">You haven't sent any profile view requests yet.</p>
          )}
          {outgoing.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 bg-zinc-50 border border-zinc-100 rounded-2xl px-5 py-4">
              <div>
                <p className="text-sm font-bold text-zinc-800">{r.toName}</p>
                <span className={`inline-flex items-center gap-1 mt-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${statusStyles[r.status]}`}>
                  {statusLabel[r.status]}
                </span>
              </div>

              {r.status === "accepted" && payingId !== r.id && (
                <button
                  onClick={() => handlePay(r)}
                  className="px-4 py-2 bg-gradient-to-r from-[#eaa488] to-[#c97d5f] text-[#3b1012] text-xs font-black rounded-xl hover:shadow-lg transition-all flex items-center gap-1.5 flex-shrink-0"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Pay to View
                </button>
              )}

              {r.status === "paid" && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 flex-shrink-0">
                  <Eye className="w-3.5 h-3.5" /> Profile unlocked
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Payment gateway */}
      <PaymentGatewayModal
        open={!!payingId}
        title="Unlock Profile"
        subtitle="One-time payment"
        amountLabel="Rs. 750"
        onCancel={() => setPayingId(null)}
        onSuccess={confirmPayment}
      />
    </div>
  );
}
