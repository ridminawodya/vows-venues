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

// Cosmetic formatting so the fields look like a real card form while
// typing. Every value here is still discarded on submit (see onSuccess
// below) — this is a simulator, not a real gateway — but the fields are now
// validated for shape/plausibility before "completing" the payment.
function formatCardNumber(value: string) {
  return value.replace(/[^0-9]/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}
function formatExpiry(value: string) {
  const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function validateCardNumber(value: string): string {
  const digits = value.replace(/[^0-9]/g, "");
  if (!digits) return "Card number is required";
  if (digits.length < 13 || digits.length > 16) return "Enter a valid card number";
  return "";
}

function validateCardName(value: string): string {
  if (!value.trim()) return "Cardholder name is required";
  if (!/^[a-zA-Z.\s'-]+$/.test(value.trim())) return "Name can only contain letters";
  return "";
}

function validateExpiry(value: string): string {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return "Enter expiry as MM/YY";
  const month = Number(match[1]);
  const year = Number(match[2]);
  if (month < 1 || month > 12) return "Enter a valid month";
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return "Card has expired";
  }
  return "";
}

function validateCvv(value: string): string {
  if (!value) return "CVV is required";
  if (value.length < 3 || value.length > 4) return "Enter a valid CVV";
  return "";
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
  const [errors, setErrors] = useState<{ cardName?: string; cardNumber?: string; expiry?: string; cvv?: string }>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const markTouched = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  // This is a demo gateway simulator, not a real payment integration — no
  // card data is sent anywhere — but the fields must still look and behave
  // like a real card form, so shape/plausibility is validated before the
  // "payment" is allowed to complete.
  const handleComplete = () => {
    const nextErrors = {
      cardNumber: validateCardNumber(cardNumber),
      cardName: validateCardName(cardName),
      expiry: validateExpiry(expiry),
      cvv: validateCvv(cvv),
    };
    setErrors(nextErrors);
    setTouched({ cardNumber: true, cardName: true, expiry: true, cvv: true });
    if (Object.values(nextErrors).some(Boolean)) return;

    setCardName("");
    setCardNumber("");
    setExpiry("");
    setCvv("");
    setErrors({});
    setTouched({});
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
                  onChange={(e) => {
                    const formatted = formatCardNumber(e.target.value);
                    setCardNumber(formatted);
                    if (touched.cardNumber) setErrors((er) => ({ ...er, cardNumber: validateCardNumber(formatted) }));
                  }}
                  onBlur={() => { markTouched("cardNumber"); setErrors((er) => ({ ...er, cardNumber: validateCardNumber(cardNumber) })); }}
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258] ${errors.cardNumber && touched.cardNumber ? "border-red-400" : "border-zinc-300"}`}
                />
              </div>
              {errors.cardNumber && touched.cardNumber && (
                <p className="mt-1 text-[11px] text-red-500">{errors.cardNumber}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Cardholder Name
              </label>
              <input
                type="text"
                placeholder="A. Perera"
                value={cardName}
                onChange={(e) => {
                  setCardName(e.target.value);
                  if (touched.cardName) setErrors((er) => ({ ...er, cardName: validateCardName(e.target.value) }));
                }}
                onBlur={() => { markTouched("cardName"); setErrors((er) => ({ ...er, cardName: validateCardName(cardName) })); }}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258] ${errors.cardName && touched.cardName ? "border-red-400" : "border-zinc-300"}`}
              />
              {errors.cardName && touched.cardName && (
                <p className="mt-1 text-[11px] text-red-500">{errors.cardName}</p>
              )}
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
                  onChange={(e) => {
                    const formatted = formatExpiry(e.target.value);
                    setExpiry(formatted);
                    if (touched.expiry) setErrors((er) => ({ ...er, expiry: validateExpiry(formatted) }));
                  }}
                  onBlur={() => { markTouched("expiry"); setErrors((er) => ({ ...er, expiry: validateExpiry(expiry) })); }}
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258] ${errors.expiry && touched.expiry ? "border-red-400" : "border-zinc-300"}`}
                />
                {errors.expiry && touched.expiry && (
                  <p className="mt-1 text-[11px] text-red-500">{errors.expiry}</p>
                )}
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
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
                    setCvv(digits);
                    if (touched.cvv) setErrors((er) => ({ ...er, cvv: validateCvv(digits) }));
                  }}
                  onBlur={() => { markTouched("cvv"); setErrors((er) => ({ ...er, cvv: validateCvv(cvv) })); }}
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258] ${errors.cvv && touched.cvv ? "border-red-400" : "border-zinc-300"}`}
                />
                {errors.cvv && touched.cvv && (
                  <p className="mt-1 text-[11px] text-red-500">{errors.cvv}</p>
                )}
              </div>
            </div>
          </div>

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
