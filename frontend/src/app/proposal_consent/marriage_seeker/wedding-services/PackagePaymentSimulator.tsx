"use client";

import React, { useState, useEffect, useRef } from "react";
import { CreditCard, Lock, CheckCircle2, XCircle, Loader2, ChevronRight, RefreshCw } from "lucide-react";
import { createPackagePayment, type CreatePaymentPayload } from "../lib/weddingApi";
import type { VendorPackage } from "../lib/weddingApi";

type Step = "details" | "processing" | "success" | "failure";
type CardType = "visa" | "mastercard" | "amex";

function detectCardType(num: string): CardType {
  const n = num.replace(/\s/g, "");
  if (/^4/.test(n)) return "visa";
  if (/^(34|37)/.test(n)) return "amex";
  return "mastercard";
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

const CARD_LOGOS: Record<CardType, string> = {
  visa: "VISA",
  mastercard: "MC",
  amex: "AMEX",
};

const PROCESSING_STEPS = [
  "Connecting to payment gateway…",
  "Verifying card details…",
  "Processing transaction…",
  "Confirming with bank…",
  "Finalising payment…",
];

interface Props {
  pkg: VendorPackage;
  categoryName: string;
  notes: string;
  onSuccess: (transactionRef: string) => void;
  onCancel: () => void;
}

export default function PackagePaymentSimulator({ pkg, categoryName, notes, onSuccess, onCancel }: Props) {
  const [step, setStep] = useState<Step>("details");

  // Form fields
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Processing state
  const [processingStep, setProcessingStep] = useState(0);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [transactionRef, setTransactionRef] = useState("");
  const [failureReason, setFailureReason] = useState("");

  const cardType = detectCardType(cardNumber);
  const amount = parseFloat(pkg.price.replace(/[^\d.]/g, "")) || 0;
  const cardLastFour = cardNumber.replace(/\s/g, "").slice(-4);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length < 13) errs.cardNumber = "Enter a valid card number";
    if (!cardHolder.trim()) errs.cardHolder = "Cardholder name is required";
    const [mm, yy] = (expiry.split("/") as [string, string?]);
    if (!mm || !yy || parseInt(mm) < 1 || parseInt(mm) > 12) errs.expiry = "Enter a valid expiry (MM/YY)";
    if (cvv.length < 3) errs.cvv = "Enter a valid CVV";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handlePay() {
    if (!validate()) return;
    setStep("processing");

    // Step through processing messages with a progress bar
    let progress = 0;
    let stepIdx = 0;
    const interval = setInterval(() => {
      progress += 4;
      setProcessingProgress(Math.min(progress, 95));
      stepIdx = Math.min(Math.floor(progress / 20), PROCESSING_STEPS.length - 1);
      setProcessingStep(stepIdx);
      if (progress >= 95) clearInterval(interval);
    }, 120);

    // Total processing time: ~3.5s
    await new Promise((r) => setTimeout(r, 3500));
    clearInterval(interval);
    setProcessingProgress(100);

    // 90% success simulation
    const success = Math.random() < 0.9;

    const payload: CreatePaymentPayload = {
      package_id: pkg.id,
      package_name: pkg.name,
      category_name: categoryName,
      amount,
      card_last_four: cardLastFour,
      card_type: cardType,
      card_holder_name: cardHolder.trim(),
      status: success ? "completed" : "failed",
      failure_reason: success ? "" : "Transaction declined by issuing bank.",
      notes,
    };

    try {
      const txn = await createPackagePayment(payload);
      setTransactionRef(txn.transaction_ref);
      if (success) {
        setStep("success");
        onSuccess(txn.transaction_ref);
      } else {
        setFailureReason("Transaction declined by issuing bank. Please try a different card or contact your bank.");
        setStep("failure");
      }
    } catch {
      setFailureReason("A network error occurred. Please try again.");
      setStep("failure");
    }
  }

  function handleRetry() {
    setStep("details");
    setProcessingProgress(0);
    setProcessingStep(0);
    setCvv("");
  }

  const inputCls = "w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all focus:border-[var(--gold)]";
  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    color: "var(--text-primary)",
    borderColor: "rgba(255,255,255,0.12)",
  } as React.CSSProperties;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.82)" }}>
      <div className="w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden"
           style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg"
                 style={{ background: "rgba(198,161,91,0.12)" }}>
              <Lock className="w-4 h-4" style={{ color: "var(--gold)" }} />
            </div>
            <h2 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Secure Payment</h2>
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {pkg.name}
            </p>
            <p className="text-base font-black" style={{ color: "var(--gold)" }}>
              LKR {parseFloat(pkg.price).toLocaleString("en-LK")}
            </p>
          </div>
        </div>

        {/* ── STEP: Details ── */}
        {step === "details" && (
          <div className="p-6 space-y-4">
            {/* Card number */}
            <div>
              <label className="block mb-1.5 text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Card Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="0000 0000 0000 0000"
                  maxLength={19}
                  className={inputCls}
                  style={{ ...inputStyle, paddingRight: "3.5rem", borderColor: fieldErrors.cardNumber ? "#f87171" : "rgba(255,255,255,0.12)" }}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black px-1.5 py-0.5 rounded"
                      style={{ background: "rgba(255,255,255,0.08)", color: "var(--text-muted)" }}>
                  {CARD_LOGOS[cardType]}
                </span>
              </div>
              {fieldErrors.cardNumber && <p className="mt-1 text-xs" style={{ color: "#f87171" }}>{fieldErrors.cardNumber}</p>}
            </div>

            {/* Card holder */}
            <div>
              <label className="block mb-1.5 text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Cardholder Name
              </label>
              <input
                type="text"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder="Name as on card"
                className={inputCls}
                style={{ ...inputStyle, borderColor: fieldErrors.cardHolder ? "#f87171" : "rgba(255,255,255,0.12)" }}
              />
              {fieldErrors.cardHolder && <p className="mt-1 text-xs" style={{ color: "#f87171" }}>{fieldErrors.cardHolder}</p>}
            </div>

            {/* Expiry + CVV */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1.5 text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  Expiry (MM/YY)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  placeholder="MM/YY"
                  maxLength={5}
                  className={inputCls}
                  style={{ ...inputStyle, borderColor: fieldErrors.expiry ? "#f87171" : "rgba(255,255,255,0.12)" }}
                />
                {fieldErrors.expiry && <p className="mt-1 text-xs" style={{ color: "#f87171" }}>{fieldErrors.expiry}</p>}
              </div>
              <div>
                <label className="block mb-1.5 text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  CVV
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="•••"
                  className={inputCls}
                  style={{ ...inputStyle, borderColor: fieldErrors.cvv ? "#f87171" : "rgba(255,255,255,0.12)" }}
                />
                {fieldErrors.cvv && <p className="mt-1 text-xs" style={{ color: "#f87171" }}>{fieldErrors.cvv}</p>}
              </div>
            </div>

            {/* Security badge */}
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                 style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)" }}>
              <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: "#4ade80" }} />
              <p className="text-xs" style={{ color: "#4ade80" }}>
                256-bit SSL encrypted · Simulation only · No real charges
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button onClick={onCancel}
                className="py-3 rounded-xl text-sm font-bold border"
                style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>
                Cancel
              </button>
              <button onClick={handlePay}
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white"
                style={{ background: "linear-gradient(135deg, #651D32, #8b2a47)" }}>
                Pay Now <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP: Processing ── */}
        {step === "processing" && (
          <div className="p-8 flex flex-col items-center gap-6 text-center">
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 rounded-full border-4 border-t-transparent animate-spin"
                   style={{ borderColor: "rgba(198,161,91,0.2)", borderTopColor: "var(--gold)" }} />
              <div className="absolute inset-3 rounded-full flex items-center justify-center"
                   style={{ background: "rgba(198,161,91,0.1)" }}>
                <CreditCard className="w-7 h-7" style={{ color: "var(--gold)" }} />
              </div>
            </div>
            <div>
              <p className="text-lg font-black mb-1" style={{ color: "var(--text-primary)" }}>Processing Payment</p>
              <p className="text-sm transition-all duration-300" style={{ color: "var(--text-muted)" }}>
                {PROCESSING_STEPS[processingStep]}
              </p>
            </div>
            <div className="w-full">
              <div className="flex justify-between text-xs mb-2" style={{ color: "var(--text-faint)" }}>
                <span>Progress</span><span>{processingProgress}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div className="h-full rounded-full transition-all duration-300"
                     style={{ width: `${processingProgress}%`, background: "var(--gold)" }} />
              </div>
            </div>
            <p className="text-xs" style={{ color: "var(--text-faint)" }}>
              Please do not close this window
            </p>
          </div>
        )}

        {/* ── STEP: Success ── */}
        {step === "success" && (
          <div className="p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center"
                 style={{ background: "rgba(34,197,94,0.12)" }}>
              <CheckCircle2 className="w-10 h-10" style={{ color: "#4ade80" }} />
            </div>
            <div>
              <p className="text-xl font-black mb-1" style={{ color: "var(--text-primary)" }}>Payment Successful!</p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Your package request has been sent to the vendor.
              </p>
            </div>
            <div className="w-full p-4 rounded-2xl space-y-2"
                 style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)" }}>
              <div className="flex justify-between text-xs">
                <span style={{ color: "var(--text-faint)" }}>Package</span>
                <span className="font-bold text-right max-w-[60%]" style={{ color: "var(--text-primary)" }}>{pkg.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: "var(--text-faint)" }}>Amount</span>
                <span className="font-bold" style={{ color: "var(--gold)" }}>LKR {parseFloat(pkg.price).toLocaleString("en-LK")}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: "var(--text-faint)" }}>Card</span>
                <span className="font-bold" style={{ color: "var(--text-primary)" }}>{CARD_LOGOS[cardType]} •••• {cardLastFour}</span>
              </div>
              <div className="flex justify-between text-xs pt-1 border-t" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                <span style={{ color: "var(--text-faint)" }}>Reference</span>
                <span className="font-black font-mono" style={{ color: "#4ade80" }}>{transactionRef}</span>
              </div>
            </div>
            <p className="text-xs" style={{ color: "var(--text-faint)" }}>
              Redirecting to your vendor engagement…
            </p>
          </div>
        )}

        {/* ── STEP: Failure ── */}
        {step === "failure" && (
          <div className="p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center"
                 style={{ background: "rgba(239,68,68,0.1)" }}>
              <XCircle className="w-10 h-10" style={{ color: "#f87171" }} />
            </div>
            <div>
              <p className="text-xl font-black mb-1" style={{ color: "var(--text-primary)" }}>Payment Failed</p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>{failureReason}</p>
            </div>
            {transactionRef && (
              <div className="w-full p-3 rounded-xl"
                   style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                  Reference: <span className="font-black font-mono" style={{ color: "#f87171" }}>{transactionRef}</span>
                </p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 w-full">
              <button onClick={onCancel}
                className="py-3 rounded-xl text-sm font-bold border"
                style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>
                Cancel
              </button>
              <button onClick={handleRetry}
                className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white"
                style={{ background: "linear-gradient(135deg, #651D32, #8b2a47)" }}>
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
