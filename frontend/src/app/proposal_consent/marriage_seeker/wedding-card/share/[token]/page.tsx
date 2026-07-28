"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Heart, Loader2, AlertTriangle } from "lucide-react";
import apiInstance from "@/lib/api";

type CardData = {
  id: number;
  title: string;
  template: string;
  bride_name: string;
  groom_name: string;
  wedding_date: string | null;
  wedding_time: string;
  venue: string;
  venue_address: string;
  message: string;
  rsvp_email: string;
  rsvp_phone: string;
  primary_color: string;
  accent_color: string;
};

const TEMPLATES: Record<string, { bg: string; textColor: string; accentColor: string; border: string; emoji: string }> = {
  classic: { bg: "linear-gradient(135deg,#1a0a10 0%,#2d0d1a 50%,#1a0a10 100%)", textColor: "#f5e6d0", accentColor: "#c6a15b", border: "2px solid rgba(198,161,91,0.5)", emoji: "🌹" },
  modern:  { bg: "linear-gradient(135deg,#0f0c1e 0%,#1e1035 50%,#0f0c1e 100%)", textColor: "#e2d9f3", accentColor: "#a78bfa", border: "2px solid rgba(167,139,250,0.5)", emoji: "✨" },
  floral:  { bg: "linear-gradient(135deg,#0a1f10 0%,#0d2916 50%,#0a1f10 100%)", textColor: "#d4f0d4", accentColor: "#4ade80", border: "2px solid rgba(74,222,128,0.4)", emoji: "🌸" },
  minimal: { bg: "linear-gradient(135deg,#18181b 0%,#27272a 50%,#18181b 100%)", textColor: "#fafafa",  accentColor: "#e4e4e7", border: "1px solid rgba(255,255,255,0.15)", emoji: "🕊️" },
  royal:   { bg: "linear-gradient(135deg,#0d0a00 0%,#1a1400 50%,#0d0a00 100%)", textColor: "#fff8e7",  accentColor: "#fbbf24", border: "2px solid rgba(251,191,36,0.6)", emoji: "👑" },
};

export default function PublicCardPage() {
  const params = useParams();
  const token = params?.token as string;
  const [card, setCard] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) return;
    apiInstance.get(`/wedding-services/wedding-cards/share/${token}/`)
      .then(res => setCard(res.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0505" }}>
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#c6a15b" }} />
    </div>
  );

  if (error || !card) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center" style={{ background: "#0a0505" }}>
      <AlertTriangle className="w-12 h-12 text-red-400" />
      <h1 className="text-2xl font-black text-white">Card Not Found</h1>
      <p className="text-gray-400">This link may be invalid or the card has been removed.</p>
    </div>
  );

  const tmpl = TEMPLATES[card.template] ?? TEMPLATES.classic;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ background: "#0a0505" }}>
      <div className="w-full max-w-md">
        <div className="rounded-3xl p-8 text-center relative overflow-hidden" style={{ background: tmpl.bg, border: tmpl.border }}>
          <div className="absolute inset-0 opacity-20"
               style={{ backgroundImage: `radial-gradient(circle at 15% 15%,${tmpl.accentColor} 0%,transparent 40%),radial-gradient(circle at 85% 85%,${tmpl.accentColor} 0%,transparent 40%)` }} />
          <div className="relative z-10 space-y-5">
            <div className="text-4xl">{tmpl.emoji}</div>
            <p className="text-xs font-bold tracking-[0.3em] uppercase" style={{ color: tmpl.accentColor, opacity: 0.8 }}>Wedding Invitation</p>
            <div>
              <p className="text-3xl font-black" style={{ color: tmpl.textColor }}>{card.bride_name || "Bride"}</p>
              <p className="text-sm font-bold my-2" style={{ color: tmpl.accentColor }}>&amp;</p>
              <p className="text-3xl font-black" style={{ color: tmpl.textColor }}>{card.groom_name || "Groom"}</p>
            </div>
            <div className="flex items-center gap-3 justify-center">
              <div className="flex-1 h-px max-w-[80px]" style={{ background: tmpl.accentColor, opacity: 0.4 }} />
              <Heart className="w-4 h-4" style={{ color: tmpl.accentColor }} />
              <div className="flex-1 h-px max-w-[80px]" style={{ background: tmpl.accentColor, opacity: 0.4 }} />
            </div>
            {card.wedding_date && (
              <div>
                <p className="font-bold text-lg" style={{ color: tmpl.textColor }}>
                  {new Date(card.wedding_date + "T00:00:00").toLocaleDateString("en-LK", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </p>
                {card.wedding_time && <p className="text-sm mt-1" style={{ color: tmpl.accentColor }}>{card.wedding_time}</p>}
              </div>
            )}
            {card.venue && (
              <div>
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: tmpl.accentColor, opacity: 0.7 }}>Venue</p>
                <p className="font-bold" style={{ color: tmpl.textColor }}>{card.venue}</p>
                {card.venue_address && <p className="text-sm mt-0.5" style={{ color: tmpl.textColor, opacity: 0.7 }}>{card.venue_address}</p>}
              </div>
            )}
            {card.message && (
              <div className="px-4 py-3 rounded-2xl"
                   style={{ background: `${tmpl.accentColor}15`, border: `1px solid ${tmpl.accentColor}25` }}>
                <p className="text-sm italic leading-relaxed" style={{ color: tmpl.textColor, opacity: 0.9 }}>{card.message}</p>
              </div>
            )}
            {(card.rsvp_email || card.rsvp_phone) && (
              <div>
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: tmpl.accentColor, opacity: 0.7 }}>RSVP</p>
                {card.rsvp_email && <p className="text-sm" style={{ color: tmpl.textColor, opacity: 0.8 }}>{card.rsvp_email}</p>}
                {card.rsvp_phone && <p className="text-sm" style={{ color: tmpl.textColor, opacity: 0.8 }}>{card.rsvp_phone}</p>}
              </div>
            )}
          </div>
        </div>
        <p className="text-center text-xs mt-4" style={{ color: "rgba(255,255,255,0.25)" }}>
          Created with Vows &amp; Venues
        </p>
      </div>
    </div>
  );
}
