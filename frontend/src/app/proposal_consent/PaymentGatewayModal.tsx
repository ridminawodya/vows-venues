"use client";

import React from "react";

interface PaymentGatewayModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  amountLabel?: string;
  onCancel: () => void;
  onSuccess: () => void;
}

export default function PaymentGatewayModal({
  open,
  title = "Complete Payment",
  subtitle = "Secure one-time payment",
  amountLabel = "Rs. 0",
  onCancel,
  onSuccess,
}: PaymentGatewayModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#e63f88] to-[#cc2d71] px-6 py-5 text-white">
          <h3 className="text-sm font-black uppercase tracking-wider">{title}</h3>
          <p className="mt-1 text-xs text-white/80">{subtitle}</p>
        </div>

        <div className="px-6 py-5">
          <div className="rounded-2xl border border-[#f1c6da] bg-[#fff3f9] p-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#9f3f72]">Amount</p>
            <p className="mt-1 text-2xl font-black text-[#5e1f47]">{amountLabel}</p>
          </div>

          <p className="mt-4 text-xs leading-6 text-zinc-500">
            This is a demo gateway confirmation. Press complete payment to continue the profile unlock flow.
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
              onClick={onSuccess}
              className="rounded-xl bg-gradient-to-r from-[#ff8eb2] to-[#e63f88] px-5 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(230,63,136,0.28)] transition hover:brightness-105"
            >
              Complete Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
