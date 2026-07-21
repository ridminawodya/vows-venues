"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";

import {
  listFaqs,
  listSupportTickets,
  submitSupportTicket,
  listLegalDocuments,
  FAQItem,
  SupportTicket,
  LegalDocument,
} from "../lib/settingsApi";

function FaqAccordion({ faqs }: { faqs: FAQItem[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  if (faqs.length === 0) return <p className="text-base" style={{ color: "var(--text-muted)" }}>No FAQs yet.</p>;
  return (
    <div className="space-y-2">
      {faqs.map((f) => (
        <div key={f.id} className="rounded-xl border border-white/10 overflow-hidden" style={{ background: "var(--bg-input)" }}>
          <button
            onClick={() => setOpenId(openId === f.id ? null : f.id)}
            className="w-full flex items-center justify-between gap-3 p-3.5 text-left"
          >
            <span className="font-bold text-base" style={{ color: "var(--text-primary)" }}>{f.question}</span>
            <ChevronDown
              className="w-4 h-4 flex-shrink-0 transition-transform"
              style={{ color: "var(--text-faint)", transform: openId === f.id ? "rotate(180deg)" : "none" }}
            />
          </button>
          {openId === f.id && (
            <p className="px-3.5 pb-3.5 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{f.answer}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function LegalAccordion({ docs }: { docs: LegalDocument[] }) {
  const [openType, setOpenType] = useState<string | null>(null);
  if (docs.length === 0) return <p className="text-base" style={{ color: "var(--text-muted)" }}>No legal documents yet.</p>;
  return (
    <div className="space-y-2">
      {docs.map((d) => (
        <div key={d.doc_type} className="rounded-xl border border-white/10 overflow-hidden" style={{ background: "var(--bg-input)" }}>
          <button
            onClick={() => setOpenType(openType === d.doc_type ? null : d.doc_type)}
            className="w-full flex items-center justify-between gap-3 p-3.5 text-left"
          >
            <span className="font-bold text-base" style={{ color: "var(--text-primary)" }}>{d.title}</span>
            <ChevronDown
              className="w-4 h-4 flex-shrink-0 transition-transform"
              style={{ color: "var(--text-faint)", transform: openType === d.doc_type ? "rotate(180deg)" : "none" }}
            />
          </button>
          {openType === d.doc_type && (
            <p className="px-3.5 pb-3.5 text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--text-muted)" }}>
              {d.content}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function SupportPanel() {
  const [loading, setLoading] = useState(true);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [docs, setDocs] = useState<LegalDocument[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [f, d, t] = await Promise.all([listFaqs(), listLegalDocuments(), listSupportTickets()]);
      setFaqs(f);
      setDocs(d);
      setTickets(t);
    } catch (err) {
      console.error("Failed to load support content", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) {
      setSendError("Please fill in both subject and message.");
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const ticket = await submitSupportTicket({ subject, message });
      setTickets((prev) => [ticket, ...prev]);
      setSubject("");
      setMessage("");
      setSent(true);
      setTimeout(() => setSent(false), 3000);
    } catch (err) {
      setSendError("Couldn't send your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>Help Center / FAQ</p>
        <FaqAccordion faqs={faqs} />
      </div>

      <div className="pt-4 border-t border-white/10">
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>Contact Us</p>
        <div className="space-y-3">
          <input
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
          <textarea
            placeholder="How can we help?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none resize-none"
            style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
          />
          {sendError && <p className="text-sm font-bold" style={{ color: "var(--danger)" }}>{sendError}</p>}
          <button
            onClick={handleSubmit}
            disabled={sending}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
            style={{ background: "var(--purple)", color: "white" }}
          >
            {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {sent ? "Sent!" : "Send Message"}
          </button>
        </div>

        {tickets.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-bold" style={{ color: "var(--text-faint)" }}>Your messages</p>
            {tickets.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-xl border border-white/10" style={{ background: "var(--bg-input)" }}>
                <div>
                  <p className="font-bold text-base" style={{ color: "var(--text-primary)" }}>{t.subject}</p>
                  <p className="text-sm" style={{ color: "var(--text-faint)" }}>{new Date(t.created_at).toLocaleDateString()}</p>
                </div>
                <span className="text-[11px] uppercase font-black px-2 py-1 rounded-full" style={{ background: "var(--gold-soft)", color: "var(--gold)" }}>
                  {t.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/10">
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>Legal Documents</p>
        <LegalAccordion docs={docs} />
      </div>
    </div>
  );
}
