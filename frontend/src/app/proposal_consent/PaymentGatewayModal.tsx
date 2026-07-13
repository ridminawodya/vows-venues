"use client";

import React, { useEffect, useState } from "react";
import { Lock, CreditCard, ShieldCheck, CheckCircle2, Loader2, X } from "lucide-react";

/**
 * Simulated payment gateway — looks and behaves like a real checkout
 * (card number / expiry / CVV entry, formatting, validation, a fake
 * "processing" delay, then a success screen) but never sends card data
 * anywhere. No real payment provider is called; this is purely a UI
 * simulation until a real gateway (Stripe/PayHere/etc.) is wired in on
 * the backend.
 */

export interface PaymentGatewayModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  amountLabel: string; // e.g. "Rs. 750"
  onCancel: () => void;
  onSuccess: () => void;
}

type Step = "form" | "processing" | "success";

function detectBrand(digits: string): "VISA" | "MASTERCARD" | "AMEX" | "CARD" {
  if (/^4/.test(digits)) return "VISA";
  if (/^5[1-5]/.test(digits)) return "MASTERCARD";
  if (/^3[47]/.test(digits)) return "AMEX";
  return "CARD";
}

function formatCardNumber(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function PaymentGatewayModal({
  open,
  title,
  subtitle = "One-time payment",
  amountLabel,
  onCancel,
  onSuccess,
}: PaymentGatewayModalProps) {
  const [step, setStep] = useState<Step>("form");
  const [cardNumber, setCardNumber] = useState("");
  const [name, setName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset state each time the modal is opened for a new payment.
  useEffect(() => {
    if (open) {
      setStep("form");
      setCardNumber("");
      setName("");
      setExpiry("");
      setCvv("");
      setErrors({});
    }
  }, [open]);

  if (!open) return null;

  const digits = cardNumber.replace(/\D/g, "");
  const brand = detectBrand(digits);

  const validate = () => {
    const next: Record<string, string> = {};
    if (digits.length !== 16) next.cardNumber = "Enter a valid 16-digit card number.";
    if (!name.trim()) next.name = "Enter the name on the card.";

    const expMatch = /^(\d{2})\/(\d{2})$/.exec(expiry);
    if (!expMatch) {
      next.expiry = "Use MM/YY.";
    } else {
      const month = Number(expMatch[1]);
      const year = 2000 + Number(expMatch[2]);
      const now = new Date();
      const isPast =
        month < 1 || month > 12 || year < now.getFullYear() ||
        (year === now.getFullYear() && month < now.getMonth() + 1);
      if (isPast) next.expiry = "Card has expired.";
    }

    if (cvv.length < 3) next.cvv = "Enter a valid CVV.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setStep("processing");
    // Simulated network/processing delay — no real charge happens here.
    setTimeout(() => setStep("success"), 1400);
  };

  const handleDone = () => {
    onSuccess();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
      <div className="bg-white rounded-2xl w-full max-w-[440px] shadow-2xl border border-zinc-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-5 border-b border-zinc-100 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#eaa488]/15 flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-5 h-5 text-[#a93c49]" />
            </div>
            <div>
              <h3 className="font-black text-lg text-zinc-900 leading-tight">{title}</h3>
              <p className="text-xs text-zinc-400">{subtitle}</p>
            </div>
          </div>
          {step === "form" && (
            <button onClick={onCancel} className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {step === "form" && (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Fake card preview */}
            <div className="relative rounded-2xl p-5 h-36 bg-gradient-to-br from-[#a93c49] via-[#7a2530] to-[#3b1012] text-white overflow-hidden shadow-lg">
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5" />
              <div className="flex items-center justify-between">
                <div className="w-9 h-6 rounded bg-[#eaa488]/70" />
                <span className="text-[11px] font-black tracking-widest opacity-80">{brand}</span>
              </div>
              <p className="mt-6 text-lg font-mono tracking-widest">
                {cardNumber ? formatCardNumber(cardNumber) : "•••• •••• •••• ••••"}
              </p>
              <div className="mt-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider opacity-80">
                <span className="truncate max-w-[60%]">{name || "Card Holder"}</span>
                <span>{expiry || "MM/YY"}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-zinc-500">Card Number</label>
              <input
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                inputMode="numeric"
                placeholder="1234 5678 9012 3456"
                className={`mt-1.5 w-full px-4 py-2.5 bg-zinc-50 border rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 transition-all ${
                  errors.cardNumber ? "border-rose-300 focus:ring-rose-100" : "border-zinc-200 focus:border-[#a93c49] focus:ring-[#a93c49]/10"
                }`}
              />
              {errors.cardNumber && <p className="text-[11px] text-rose-500 mt-1">{errors.cardNumber}</p>}
            </div>

            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-zinc-500">Name on Card</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="A. Perera"
                className={`mt-1.5 w-full px-4 py-2.5 bg-zinc-50 border rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 transition-all ${
                  errors.name ? "border-rose-300 focus:ring-rose-100" : "border-zinc-200 focus:border-[#a93c49] focus:ring-[#a93c49]/10"
                }`}
              />
              {errors.name && <p className="text-[11px] text-rose-500 mt-1">{errors.name}</p>}
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-zinc-500">Expiry</label>
                <input
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  inputMode="numeric"
                  placeholder="MM/YY"
                  className={`mt-1.5 w-full px-4 py-2.5 bg-zinc-50 border rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 transition-all ${
                    errors.expiry ? "border-rose-300 focus:ring-rose-100" : "border-zinc-200 focus:border-[#a93c49] focus:ring-[#a93c49]/10"
                  }`}
                />
                {errors.expiry && <p className="text-[11px] text-rose-500 mt-1">{errors.expiry}</p>}
              </div>
              <div className="flex-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-zinc-500">CVV</label>
                <input
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  type="password"
                  placeholder="•••"
                  className={`mt-1.5 w-full px-4 py-2.5 bg-zinc-50 border rounded-xl text-sm font-medium text-zinc-800 focus:outline-none focus:ring-2 transition-all ${
                    errors.cvv ? "border-rose-300 focus:ring-rose-100" : "border-zinc-200 focus:border-[#a93c49] focus:ring-[#a93c49]/10"
                  }`}
                />
                {errors.cvv && <p className="text-[11px] text-rose-500 mt-1">{errors.cvv}</p>}
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium pt-1">
              <Lock className="w-3.5 h-3.5" /> This is a simulated checkout — no card details are sent or stored.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2.5 text-sm font-bold text-zinc-400 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#a93c49] to-[#7a2530] text-white text-sm font-bold rounded-xl shadow hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" /> Pay {amountLabel}
              </button>
            </div>
          </form>
        )}

        {step === "processing" && (
          <div className="p-10 flex flex-col items-center text-center gap-4">
            <Loader2 className="w-10 h-10 text-[#a93c49] animate-spin" />
            <div>
              <p className="text-sm font-black text-zinc-800">Processing payment…</p>
              <p className="text-xs text-zinc-400 mt-1">Contacting payment gateway, please wait.</p>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="p-8 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>
            <div>
              <p className="text-base font-black text-zinc-900">Payment Successful</p>
              <p className="text-xs text-zinc-400 mt-1">
                {amountLabel} charged to card ending {digits.slice(-4) || "••••"}.
              </p>
            </div>
            <div className="w-full flex items-center gap-1.5 justify-center text-[11px] text-zinc-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Simulated transaction — no real charge was made.
            </div>
            <button
              onClick={handleDone}
              className="w-full mt-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-bold rounded-xl shadow hover:bg-emerald-700 transition-colors"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
