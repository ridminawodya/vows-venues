"use client";

import React, { useState } from "react";
import { CreditCard, Lock } from "lucide-react";

interface PaymentGatewayModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  amountLabel?: string;
  onCancel: () => void;
  onSuccess: () => void;
}

type CardTypeId = "visa" | "mastercard" | "amex" | "discover";

interface CardTypeConfig {
  id: CardTypeId;
  label: string;
  digits: number; // total card-number digits, excluding spaces
  cvvDigits: number;
  groups: number[]; // digit-grouping for display, e.g. [4,4,4,4]
  prefixes: string[]; // valid leading digits for this brand
}

const CARD_TYPES: CardTypeConfig[] = [
  {
    id: "visa",
    label: "Visa",
    digits: 16,
    cvvDigits: 3,
    groups: [4, 4, 4, 4],
    prefixes: ["4"],
  },
  {
    id: "mastercard",
    label: "Mastercard",
    digits: 16,
    cvvDigits: 3,
    groups: [4, 4, 4, 4],
    prefixes: ["51", "52", "53", "54", "55", "22", "23", "24", "25", "26", "27"],
  },
  {
    id: "amex",
    label: "Amex",
    digits: 15,
    cvvDigits: 4,
    groups: [4, 6, 5],
    prefixes: ["34", "37"],
  },
  {
    id: "discover",
    label: "Discover",
    digits: 16,
    cvvDigits: 3,
    groups: [4, 4, 4, 4],
    prefixes: ["6011", "65"],
  },
];

// Small, original brand marks (not the real trademarked logos) just
// distinctive enough to read as "Visa", "Mastercard" etc. at a glance in
// the card-type picker.
function CardBrandMark({ id }: { id: CardTypeId }) {
  switch (id) {
    case "visa":
      return (
        <svg viewBox="0 0 48 30" className="h-6 w-11" aria-hidden>
          <rect width="48" height="30" rx="5" fill="#1434CB" />
          <text x="24" y="20" textAnchor="middle" fontSize="12" fontStyle="italic" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
            VISA
          </text>
        </svg>
      );
    case "mastercard":
      return (
        <svg viewBox="0 0 48 30" className="h-6 w-11" aria-hidden>
          <rect width="48" height="30" rx="5" fill="#F4F4F5" />
          <circle cx="20" cy="15" r="9" fill="#EB001B" />
          <circle cx="28" cy="15" r="9" fill="#F79E1B" fillOpacity="0.85" />
        </svg>
      );
    case "amex":
      return (
        <svg viewBox="0 0 48 30" className="h-6 w-11" aria-hidden>
          <rect width="48" height="30" rx="5" fill="#006FCF" />
          <text x="24" y="19" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
            AMEX
          </text>
        </svg>
      );
    case "discover":
      return (
        <svg viewBox="0 0 48 30" className="h-6 w-11" aria-hidden>
          <rect width="48" height="30" rx="5" fill="#4A4A4A" />
          <circle cx="37" cy="15" r="8" fill="#F68121" />
          <text x="18" y="19" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
            DISCOVER
          </text>
        </svg>
      );
  }
}

function formatCardNumber(raw: string, cardType: CardTypeConfig | null) {
  const digits = raw.replace(/[^0-9]/g, "").slice(0, cardType?.digits ?? 16);
  const groups = cardType?.groups ?? [4, 4, 4, 4];
  const parts: string[] = [];
  let idx = 0;
  for (const size of groups) {
    if (idx >= digits.length) break;
    parts.push(digits.slice(idx, idx + size));
    idx += size;
  }
  return parts.join(" ");
}

function formatExpiry(value: string) {
  const digits = value.replace(/[^0-9]/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

// Standard Luhn checksum — catches obviously mistyped card numbers without
// needing a real processor.
function passesLuhn(digitsOnly: string) {
  let sum = 0;
  let alternate = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let n = parseInt(digitsOnly[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

export default function PaymentGatewayModal({
  open,
  title = "Complete Payment",
  subtitle = "Secure one-time payment",
  amountLabel = "Rs. 0",
  onCancel,
  onSuccess,
}: PaymentGatewayModalProps) {
  const [cardTypeId, setCardTypeId] = useState<CardTypeId | null>(null);
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isProcessing, setIsProcessing] = useState(false);

  if (!open) return null;

  const cardType = CARD_TYPES.find((t) => t.id === cardTypeId) ?? null;

  const resetFields = () => {
    setCardTypeId(null);
    setCardName("");
    setCardNumber("");
    setExpiry("");
    setCvv("");
    setErrors({});
  };

  const handleCancel = () => {
    resetFields();
    onCancel();
  };

  const selectCardType = (type: CardTypeConfig) => {
    setCardTypeId(type.id);
    // Re-clamp whatever was already typed to the new brand's rules.
    setCardNumber((prev) => formatCardNumber(prev, type));
    setCvv((prev) => prev.slice(0, type.cvvDigits));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cardType;
      delete next.cardNumber;
      delete next.cvv;
      return next;
    });
  };

  const validate = (): boolean => {
    const newErrors: { [key: string]: string } = {};
    const digitsOnly = cardNumber.replace(/[^0-9]/g, "");

    if (!cardType) {
      newErrors.cardType = "Select a card type.";
    }

    if (!cardName.trim()) {
      newErrors.cardName = "Cardholder name is required.";
    } else if (!/^[a-zA-Z\s.'-]{2,}$/.test(cardName.trim())) {
      newErrors.cardName = "Enter the name as it appears on the card.";
    }

    if (!digitsOnly) {
      newErrors.cardNumber = "Card number is required.";
    } else if (cardType && digitsOnly.length !== cardType.digits) {
      newErrors.cardNumber = `${cardType.label} card numbers must have ${cardType.digits} digits.`;
    } else if (cardType && !cardType.prefixes.some((p) => digitsOnly.startsWith(p))) {
      newErrors.cardNumber = `That number doesn't look like a ${cardType.label} card.`;
    } else if (cardType && !passesLuhn(digitsOnly)) {
      newErrors.cardNumber = "Card number is invalid.";
    }

    if (!expiry) {
      newErrors.expiry = "Expiry date is required.";
    } else if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      newErrors.expiry = "Use MM/YY format.";
    } else {
      const [mm, yy] = expiry.split("/").map((n) => parseInt(n, 10));
      if (mm < 1 || mm > 12) {
        newErrors.expiry = "Enter a valid month.";
      } else {
        const now = new Date();
        const currentYear = now.getFullYear() % 100;
        const currentMonth = now.getMonth() + 1;
        if (yy < currentYear || (yy === currentYear && mm < currentMonth)) {
          newErrors.expiry = "This card has expired.";
        }
      }
    }

    if (!cvv) {
      newErrors.cvv = "CVV is required.";
    } else if (cardType && cvv.length !== cardType.cvvDigits) {
      newErrors.cvv = `Enter the ${cardType.cvvDigits}-digit security code.`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Simulator only — no real processor is called. Validation above still
  // gates submission the way a real gateway would (correct brand, valid
  // Luhn check, non-expired date, matching CVV length) before onSuccess
  // fires and the parent records the transaction.
  const handleComplete = () => {
    if (!validate()) return;
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      resetFields();
      onSuccess();
    }, 600);
  };

  const inputBase =
    "w-full rounded-xl border px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-[#651D32] to-[#4E1626] px-6 py-5 text-white">
          <h3 className="text-sm font-black uppercase tracking-wider">{title}</h3>
          <p className="mt-1 text-xs text-white/80">{subtitle}</p>
        </div>

        <div className="px-6 py-5">
          <div className="rounded-2xl border border-[#f1c6da] bg-[#fff3f9] p-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#9f3f72]">Amount</p>
            <p className="mt-1 text-2xl font-black text-[#5e1f47]">{amountLabel}</p>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Card Type
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CARD_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectCardType(t)}
                  className={`flex flex-col items-center gap-1 rounded-xl border bg-white px-2 py-2.5 shadow-sm transition ${
                    cardTypeId === t.id
                      ? "border-[#651D32] ring-2 ring-[#651D32] ring-offset-1"
                      : "border-zinc-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <CardBrandMark id={t.id} />
                  <span className="text-[10px] font-bold text-zinc-600">{t.label}</span>
                </button>
              ))}
            </div>
            {errors.cardType && <p className="mt-1 text-xs text-rose-500">{errors.cardType}</p>}
          </div>

          <fieldset disabled={!cardType} className="mt-4 space-y-3 disabled:opacity-50">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                Card Number
              </label>
              <div className="relative">
                <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={cardType?.id === "amex" ? "3782 822463 10005" : "4242 4242 4242 4242"}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value, cardType))}
                  className={`${inputBase} pl-9 pr-3 ${errors.cardNumber ? "border-rose-400" : "border-zinc-300"}`}
                />
              </div>
              {errors.cardNumber && <p className="mt-1 text-xs text-rose-500">{errors.cardNumber}</p>}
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
                className={`${inputBase} ${errors.cardName ? "border-rose-400" : "border-zinc-300"}`}
              />
              {errors.cardName && <p className="mt-1 text-xs text-rose-500">{errors.cardName}</p>}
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
                  className={`${inputBase} ${errors.expiry ? "border-rose-400" : "border-zinc-300"}`}
                />
                {errors.expiry && <p className="mt-1 text-xs text-rose-500">{errors.expiry}</p>}
              </div>
              <div className="w-24">
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  CVV
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={cardType?.cvvDigits === 4 ? "1234" : "123"}
                  value={cvv}
                  onChange={(e) =>
                    setCvv(e.target.value.replace(/[^0-9]/g, "").slice(0, cardType?.cvvDigits ?? 3))
                  }
                  className={`${inputBase} ${errors.cvv ? "border-rose-400" : "border-zinc-300"}`}
                />
                {errors.cvv && <p className="mt-1 text-xs text-rose-500">{errors.cvv}</p>}
              </div>
            </div>
          </fieldset>

          <p className="mt-4 flex items-center gap-1.5 text-xs leading-6 text-zinc-500">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Your payment details are encrypted and processed securely.
          </p>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleComplete}
              disabled={isProcessing}
              className="rounded-xl bg-gradient-to-r from-[#7A2740] to-[#651D32] px-5 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(101,29,50,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isProcessing ? "Processing..." : "Complete Payment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
