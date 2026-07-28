"use client";

import React, { useState } from "react";
import { CreditCard } from "lucide-react";

interface PaymentGatewayModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  amountLabel?: string;
  onCancel: () => void;
  onSuccess: () => void;
}

// Cosmetic-only formatting so the fields look like a real card form while
// typing — none of this is validated, and every value here is discarded on
// submit (see onSuccess below). Purely a visual simulator, no real gateway.
function formatCardNumber(value: string) {
  return value.replace(/[^0-9]/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}
function formatExpiry(value: string) {
  const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export default function PaymentGatewayModal({
  open,
  title = "Complete Payment",
  subtitle = "Secure one-time payment",
  amountLabel = "Rs. 0",
  onCancel,
  onSuccess,
}: PaymentGatewayModalProps) {
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  if (!open) return null;

  // No validation on purpose — this is a demo gateway simulator, not a real
  // payment integration, so every field here is optional/unchecked and
  // submitting always succeeds regardless of what (if anything) was typed.
  const handleComplete = () => {
    setCardName("");
    setCardNumber("");
    setExpiry("");
    setCvv("");
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#651D32] to-[#4E1626] px-6 py-5 text-white">
          <h3 className="text-sm font-black uppercase tracking-wider">{title}</h3>
          <p className="mt-1 text-xs text-white/80">{subtitle}</p>
        </div>

        <div className="px-6 py-5">
          <div className="rounded-2xl border border-[#f1c6da] bg-[#fff3f9] p-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#9f3f72]">Amount</p>
            <p className="mt-1 text-2xl font-black text-[#5e1f47]">{amountLabel}</p>
          </div>

          <div className="mt-5 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Card Number
              </label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  className="w-full rounded-xl border border-zinc-300 py-2.5 pl-9 pr-3 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Cardholder Name
              </label>
              <input
                type="text"
                placeholder="A. Perera"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]"
              />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Expiry
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]"
                />
              </div>
              <div className="w-24">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  CVV
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="123"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]"
                />
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-6 text-zinc-500">
            This is a demo gateway simulator — card details aren't validated or sent anywhere. Press complete payment to continue the profile unlock flow.
          </p>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleComplete}
              className="rounded-xl bg-gradient-to-r from-[#7A2740] to-[#651D32] px-5 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(101,29,50,0.28)] transition hover:brightness-105"
            >
              Complete Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
