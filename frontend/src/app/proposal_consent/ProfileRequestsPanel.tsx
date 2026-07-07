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
  RefreshCcw,
  UserCog,
} from "lucide-react";
import { useAppState } from "./AppStateContext";
import {
  DEMO_ACCOUNTS,
  getActiveDemoEmail,
  setActiveDemoEmail,
  getOtherAccounts,
  getIncomingRequests,
  getOutgoingRequests,
  sendRequest,
  acceptRequest,
  declineRequest,
  payForRequest,
  subscribeToRequestChanges,
  type ProfileViewRequest,
} from "./profileRequestStore";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-violet-50 text-[#6B21A8] border-violet-200",
  declined: "bg-rose-50 text-rose-700 border-rose-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const statusLabel: Record<string, string> = {
  pending: "Awaiting response",
  accepted: "Accepted — payment required",
  declined: "Declined",
  paid: "Paid — profile unlocked",
};

export default function ProfileRequestsPanel() {
  const { triggerNotification } = useAppState();
  const [activeEmail, setActiveEmailState] = useState(getActiveDemoEmail());
  const [incoming, setIncoming] = useState<ProfileViewRequest[]>([]);
  const [outgoing, setOutgoing] = useState<ProfileViewRequest[]>([]);
  const [message, setMessage] = useState("Hi, I'd like to view your profile.");
  const [payingId, setPayingId] = useState<string | null>(null);

  const refresh = (email = activeEmail) => {
    setIncoming(getIncomingRequests(email));
    setOutgoing(getOutgoingRequests(email));
  };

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
    triggerNotification("Request Sent", `Profile view request sent to ${otherAccount.fullName}.`, "proposal");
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

  const confirmPayment = (r: ProfileViewRequest) => {
    payForRequest(r.id);
    setPayingId(null);
    triggerNotification("Payment Successful", `${r.toName}'s profile is now unlocked.`, "consent");
    refresh();
  };

  const activeAccount = DEMO_ACCOUNTS.find((a) => a.email === activeEmail) ?? DEMO_ACCOUNTS[0];

  return (
    <div className="space-y-5">
      {/* Demo account switcher — for testing both sides of the flow in one browser.
          Remove this once real per-account login is wired to the backend. */}
      <div className="flex flex-wrap items-center gap-3 bg-[#6B21A8]/5 border border-[#6B21A8]/10 rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#6B21A8]">
          <UserCog className="w-4 h-4" /> Demo: viewing as
        </div>
        <div className="flex items-center gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              onClick={() => handleSwitchAccount(acc.email)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                acc.email === activeEmail
                  ? "bg-[#6B21A8] text-white shadow"
                  : "bg-white text-zinc-500 border border-zinc-200 hover:text-[#6B21A8]"
              }`}
            >
              {acc.fullName}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-zinc-400 ml-auto">{activeAccount.email}</span>
      </div>

      {/* Send a request */}
      {otherAccount && (
        <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-[#6B21A8]/6 to-transparent px-6 py-5 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6B21A8]/8 flex items-center justify-center">
                <Send className="w-5 h-5 text-[#6B21A8]" />
              </div>
              <div>
                <h3 className="text-sm font-black text-zinc-800 uppercase tracking-wider">
                  Request to view {otherAccount.fullName}'s profile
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
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-700 focus:outline-none focus:border-[#6B21A8] focus:ring-2 focus:ring-[#6B21A8]/10 transition-all resize-none"
            />
            <button
              onClick={handleSend}
              className="px-5 py-2.5 bg-gradient-to-r from-[#6B21A8] to-[#7d1f3f] text-white text-sm font-bold rounded-xl shadow hover:shadow-lg hover:shadow-[#6B21A8]/25 transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Send Request
            </button>
          </div>
        </div>
      )}

      {/* Incoming requests */}
      <div className="bg-white border border-zinc-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center gap-3">
          <Inbox className="w-4 h-4 text-[#6B21A8]" />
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
          <Clock className="w-4 h-4 text-[#6B21A8]" />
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
                  className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] to-[#b8912a] text-[#3B0764] text-xs font-black rounded-xl hover:shadow-lg transition-all flex items-center gap-1.5 flex-shrink-0"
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

      {/* Payment modal */}
      {payingId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-white p-8 rounded-2xl w-[420px] shadow-2xl border border-zinc-100">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-[#7d1f3f]" />
              </div>
              <div>
                <h3 className="font-black text-lg text-zinc-900">Unlock Profile</h3>
                <p className="text-xs text-zinc-400">One-time payment</p>
              </div>
            </div>
            <div className="p-4 bg-[#D4AF37]/10 rounded-xl border border-[#D4AF37]/30 mb-6">
              <p className="text-2xl font-black text-[#7d1f3f]">Rs. 750</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPayingId(null)} className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={() => {
                  const r = outgoing.find((x) => x.id === payingId);
                  if (r) confirmPayment(r);
                }}
                className="flex-1 px-4 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl shadow hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <RefreshCcw className="w-4 h-4" /> Pay Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
