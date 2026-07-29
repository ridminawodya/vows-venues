"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Heart, Sparkles, Plus, Edit3, Trash2, Share2, Download,
  X, Copy, Check, ExternalLink, ImagePlus, User2, Palette, Type,
} from "lucide-react";
import {
  listWeddingCards, createWeddingCard, updateWeddingCard,
  deleteWeddingCard, type DigitalWeddingCard,
} from "../lib/weddingApi";

// ── Template definitions ──────────────────────────────────────────────
type TemplateKey = "classic" | "modern" | "floral" | "minimal" | "royal";
type FontStyle = "serif" | "script" | "modern" | "bold";

const TEMPLATES = [
  { key: "classic" as TemplateKey, label: "Classic Elegance", emoji: "🌹",
    bg: "linear-gradient(160deg,#1a0810 0%,#2d0d1a 40%,#3d1525 60%,#1a0810 100%)",
    textColor: "#f5e6d0", accentColor: "#c6a15b", border: "2px solid rgba(198,161,91,0.5)",
    particles: ["❤️","🌹","✨","💫","🌸"] },
  { key: "modern" as TemplateKey, label: "Modern Romance", emoji: "✨",
    bg: "linear-gradient(160deg,#0a0818 0%,#12082e 40%,#1a0d3e 60%,#0a0818 100%)",
    textColor: "#e2d9f3", accentColor: "#a78bfa", border: "2px solid rgba(167,139,250,0.5)",
    particles: ["💜","⭐","✨","💫","🔮"] },
  { key: "floral" as TemplateKey, label: "Floral Garden", emoji: "🌸",
    bg: "linear-gradient(160deg,#071510 0%,#0d2416 40%,#0f2e1a 60%,#071510 100%)",
    textColor: "#d4f0d4", accentColor: "#4ade80", border: "2px solid rgba(74,222,128,0.4)",
    particles: ["🌸","🌺","🍃","🌿","🌼"] },
  { key: "minimal" as TemplateKey, label: "Minimalist", emoji: "🕊️",
    bg: "linear-gradient(160deg,#141416 0%,#1c1c1f 40%,#242427 60%,#141416 100%)",
    textColor: "#fafafa", accentColor: "#e4e4e7", border: "1px solid rgba(255,255,255,0.15)",
    particles: ["🕊️","○","·","✦","◇"] },
  { key: "royal" as TemplateKey, label: "Royal Gold", emoji: "👑",
    bg: "linear-gradient(160deg,#0c0900 0%,#1a1200 40%,#231800 60%,#0c0900 100%)",
    textColor: "#fff8e7", accentColor: "#fbbf24", border: "2px solid rgba(251,191,36,0.6)",
    particles: ["👑","⚜️","✨","💛","🌟"] },
];

const FONT_STYLES = [
  { key: "serif"  as FontStyle, label: "Classic Serif",  fontFamily: "Georgia, 'Times New Roman', serif", preview: "Aa" },
  { key: "script" as FontStyle, label: "Elegant Script", fontFamily: "'Dancing Script', cursive, Georgia, serif", preview: "𝒜𝒶" },
  { key: "modern" as FontStyle, label: "Modern Sans",    fontFamily: "'Segoe UI', system-ui, sans-serif", preview: "Aa" },
  { key: "bold"   as FontStyle, label: "Bold Impact",    fontFamily: "'Impact', 'Arial Black', sans-serif", preview: "Aa" },
];

function getTemplate(key: string) { return TEMPLATES.find(t => t.key === key) ?? TEMPLATES[0]; }
function getFontFamily(style: string) { return FONT_STYLES.find(f => f.key === style)?.fontFamily ?? FONT_STYLES[0].fontFamily; }

// ── Floating particles ────────────────────────────────────────────────
function FloatingParticles({ particles, accent }: { particles: string[]; accent: string }) {
  const items = Array.from({ length: 12 }, (_, i) => ({
    particle: particles[i % particles.length],
    left: `${5 + (i * 8) % 90}%`,
    delay: `${(i * 0.4) % 4}s`,
    duration: `${4 + (i * 0.5) % 4}s`,
    size: i % 3 === 0 ? "text-xl" : i % 3 === 1 ? "text-sm" : "text-xs",
  }));
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 1 }}>
      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(110%) rotate(0deg); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.3; }
          100% { transform: translateY(-20%) rotate(360deg); opacity: 0; }
        }
      `}</style>
      {items.map((item, i) => (
        <span key={i} className={`absolute ${item.size} select-none`}
              style={{ left: item.left, bottom: 0,
                       animation: `floatUp ${item.duration} ${item.delay} infinite linear`,
                       filter: "drop-shadow(0 0 3px " + accent + "88)" }}>
          {item.particle}
        </span>
      ))}
    </div>
  );
}

// ── CardPreview ───────────────────────────────────────────────────────
function CardPreview({ card, forPrint = false, placeholderDates = false }: {
  card: Partial<DigitalWeddingCard & { card_data?: any }>;
  forPrint?: boolean;
  // Sample/demo cards (e.g. the empty-state hero) shouldn't show a
  // real-looking date — this swaps in generic placeholder text instead.
  placeholderDates?: boolean;
}) {
  const tmpl = getTemplate(card.template ?? "classic");
  const cd = (card.card_data as any) ?? {};
  const fontFamily = getFontFamily(cd.fontStyle ?? "serif");
  const bgImage = cd.bgImage as string | undefined;
  const couplePhoto = cd.couplePhoto as string | undefined;

  return (
    <div className="rounded-3xl relative overflow-hidden"
         style={{ border: tmpl.border, minHeight: forPrint ? "500px" : "420px", fontFamily }}>
      {bgImage ? (
        <>
          <div className="absolute inset-0"
               style={{ backgroundImage: `url(${bgImage})`, backgroundSize: "cover", backgroundPosition: "center" }} />
          <div className="absolute inset-0" style={{ background: tmpl.bg + "cc" }} />
        </>
      ) : (
        <div className="absolute inset-0" style={{ background: tmpl.bg }} />
      )}
      <div className="absolute inset-0 opacity-25"
           style={{ backgroundImage: `radial-gradient(circle at 15% 15%,${tmpl.accentColor} 0%,transparent 40%),radial-gradient(circle at 85% 85%,${tmpl.accentColor} 0%,transparent 40%)`, zIndex: 1 }} />
      {!forPrint && <FloatingParticles particles={tmpl.particles} accent={tmpl.accentColor} />}
      <div className="absolute top-3 left-3 text-lg opacity-40" style={{ color: tmpl.accentColor, zIndex: 2 }}>❋</div>
      <div className="absolute top-3 right-3 text-lg opacity-40" style={{ color: tmpl.accentColor, zIndex: 2 }}>❋</div>
      <div className="absolute bottom-3 left-3 text-lg opacity-40" style={{ color: tmpl.accentColor, zIndex: 2 }}>❋</div>
      <div className="absolute bottom-3 right-3 text-lg opacity-40" style={{ color: tmpl.accentColor, zIndex: 2 }}>❋</div>
      <div className="absolute inset-2.5 rounded-2xl pointer-events-none"
           style={{ border: `1px solid ${tmpl.accentColor}30`, zIndex: 2 }} />
      <div className="relative z-10 p-8 text-center space-y-4">
        {couplePhoto && (
          <div className="flex justify-center mb-2">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4"
                 style={{ borderColor: tmpl.accentColor + "80" }}>
              <img src={couplePhoto} alt="couple" className="w-full h-full object-cover" />
            </div>
          </div>
        )}
        <div className="text-4xl">{tmpl.emoji}</div>
        <p className="text-xs font-bold tracking-[0.35em] uppercase"
           style={{ color: tmpl.accentColor, opacity: 0.9, fontFamily: "system-ui" }}>✦ Wedding Invitation ✦</p>
        <div>
          <p className="font-black leading-tight"
             style={{ color: tmpl.textColor, fontSize: "clamp(1.5rem,5vw,2rem)" }}>
            {card.bride_name || "Bride Name"}
          </p>
          <div className="flex items-center gap-2 justify-center my-2">
            <div className="flex-1 h-px max-w-15"
                 style={{ background: `linear-gradient(to right,transparent,${tmpl.accentColor})` }} />
            <span className="text-lg" style={{ color: tmpl.accentColor }}>♥</span>
            <div className="flex-1 h-px max-w-15"
                 style={{ background: `linear-gradient(to left,transparent,${tmpl.accentColor})` }} />
          </div>
          <p className="font-black leading-tight"
             style={{ color: tmpl.textColor, fontSize: "clamp(1.5rem,5vw,2rem)" }}>
            {card.groom_name || "Groom Name"}
          </p>
        </div>
        <div className="flex items-center gap-2 justify-center">
          <span style={{ color: tmpl.accentColor, opacity: 0.5 }}>——◈——</span>
        </div>
        {(card.wedding_date || placeholderDates) && (
          <div className="px-4 py-3 rounded-2xl mx-auto inline-block"
               style={{ background: `${tmpl.accentColor}18`, border: `1px solid ${tmpl.accentColor}30` }}>
            <p className="font-bold text-sm" style={{ color: tmpl.textColor, fontFamily: "system-ui" }}>
              {placeholderDates
                ? "Your Special Date"
                : new Date(card.wedding_date + "T00:00:00").toLocaleDateString("en-LK", {
                    weekday: "long", day: "numeric", month: "long", year: "numeric",
                  })}
            </p>
            {(card.wedding_time || placeholderDates) && (
              <p className="text-xs mt-0.5 font-bold" style={{ color: tmpl.accentColor, fontFamily: "system-ui" }}>
                ⏰ {placeholderDates ? "Your Special Time" : card.wedding_time}
              </p>
            )}
          </div>
        )}
        {card.venue && (
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-0.5"
               style={{ color: tmpl.accentColor, opacity: 0.8, fontFamily: "system-ui" }}>📍 Venue</p>
            <p className="font-bold text-sm" style={{ color: tmpl.textColor }}>{card.venue}</p>
            {card.venue_address && (
              <p className="text-xs mt-0.5" style={{ color: tmpl.textColor, opacity: 0.7, fontFamily: "system-ui" }}>
                {card.venue_address}
              </p>
            )}
          </div>
        )}
        {card.message && (
          <div className="px-5 py-3 rounded-2xl"
               style={{ background: `${tmpl.accentColor}12`, border: `1px solid ${tmpl.accentColor}20` }}>
            <p className="text-xs italic leading-relaxed" style={{ color: tmpl.textColor, opacity: 0.9 }}>
              &ldquo;{card.message}&rdquo;
            </p>
          </div>
        )}
        {(card.rsvp_email || card.rsvp_phone) && (
          <div className="pt-1">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-1"
               style={{ color: tmpl.accentColor, opacity: 0.8, fontFamily: "system-ui" }}>RSVP</p>
            {card.rsvp_email && (
              <p className="text-xs" style={{ color: tmpl.textColor, opacity: 0.8, fontFamily: "system-ui" }}>
                {card.rsvp_email}
              </p>
            )}
            {card.rsvp_phone && (
              <p className="text-xs" style={{ color: tmpl.textColor, opacity: 0.8, fontFamily: "system-ui" }}>
                {card.rsvp_phone}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── CardForm ──────────────────────────────────────────────────────────
type CardFormData = Omit<DigitalWeddingCard, "id" | "share_token" | "created_at" | "updated_at">;

const emptyCard: CardFormData = {
  title: "Our Wedding Invitation",
  template: "classic",
  bride_name: "",
  groom_name: "",
  wedding_date: null,
  wedding_time: "10:00 AM",
  venue: "",
  venue_address: "",
  message: "We joyfully invite you to celebrate the beginning of our forever together.",
  rsvp_email: "",
  rsvp_phone: "",
  primary_color: "#651D32",
  accent_color: "#C6A15B",
  card_data: {},
  is_published: true,
};

function CardForm({ initial, onSave, onCancel, saving }: {
  initial?: Partial<DigitalWeddingCard>;
  onSave: (d: CardFormData) => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<CardFormData>({ ...emptyCard, ...initial });
  // Media first — a background sets the mood before anyone types a name,
  // so "add a photo, then fill in the details" is the natural creative order.
  const [tab, setTab] = useState<"media" | "details" | "style">("media");
  const bgRef   = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const cd = (form.card_data as any) ?? {};
  const setCD = (patch: object) =>
    setForm(f => ({ ...f, card_data: { ...(f.card_data as any), ...patch } }));

  const handleImg = (e: React.ChangeEvent<HTMLInputElement>, field: "bgImage" | "couplePhoto") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { alert("Image must be under 3 MB"); return; }
    const r = new FileReader();
    r.onload = ev => setCD({ [field]: ev.target?.result as string });
    r.readAsDataURL(file);
  };

  const inp = "w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all focus:border-[var(--gold)]";
  const is = {
    background: "rgba(255,255,255,0.05)",
    color: "var(--text-primary)",
    borderColor: "rgba(255,255,255,0.12)",
  } as const;

  const tabs = [
    { k: "media"    as const, l: "Background", icon: "🖼️" },
    { k: "details"  as const, l: "Details",     icon: "✏️" },
    { k: "style"    as const, l: "Style",       icon: "🎨" },
  ];
  const tabIndex = tabs.findIndex(t => t.k === tab);

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Form column */}
      <div className="flex flex-col flex-1 min-w-0" style={{ maxHeight: "78vh" }}>
        {/* Step progress */}
        <div className="flex items-center gap-2 mb-4">
          {tabs.map((t, i) => (
            <React.Fragment key={t.k}>
              <button onClick={() => setTab(t.k)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-xs font-bold transition-all shrink-0"
                      style={{
                        background: tab === t.k ? "linear-gradient(135deg,#651D32,#8b2a47)" : "rgba(255,255,255,0.05)",
                        color: tab === t.k ? "#fff" : i <= tabIndex ? "var(--gold)" : "var(--text-faint)",
                        border: `1px solid ${tab === t.k ? "transparent" : "rgba(255,255,255,0.08)"}`,
                      }}>
                <span className="flex items-center justify-center w-5 h-5 rounded-full text-[10px]"
                      style={{ background: tab === t.k ? "rgba(255,255,255,0.25)" : "rgba(198,161,91,0.15)" }}>
                  {i + 1}
                </span>
                <span>{t.icon} {t.l}</span>
              </button>
              {i < tabs.length - 1 && (
                <div className="flex-1 h-px" style={{ background: i < tabIndex ? "var(--gold)" : "rgba(255,255,255,0.08)" }} />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 space-y-4 pr-1">
        {/* Details tab */}
        {tab === "details" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Bride Name</label>
                <input value={form.bride_name}
                       onChange={e => setForm(f => ({ ...f, bride_name: e.target.value }))}
                       placeholder="Bride's name" className={inp} style={is} />
              </div>
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Groom Name</label>
                <input value={form.groom_name}
                       onChange={e => setForm(f => ({ ...f, groom_name: e.target.value }))}
                       placeholder="Groom's name" className={inp} style={is} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Wedding Date</label>
                <input type="date" value={form.wedding_date ?? ""}
                       onChange={e => setForm(f => ({ ...f, wedding_date: e.target.value || null }))}
                       className={inp} style={{ ...is, colorScheme: "dark" }} />
              </div>
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Time</label>
                <input value={form.wedding_time}
                       onChange={e => setForm(f => ({ ...f, wedding_time: e.target.value }))}
                       placeholder="10:00 AM" className={inp} style={is} />
              </div>
            </div>
            <div>
              <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Venue</label>
              <input value={form.venue}
                     onChange={e => setForm(f => ({ ...f, venue: e.target.value }))}
                     placeholder="e.g. Galadari Hotel" className={inp} style={is} />
            </div>
            <div>
              <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Venue Address</label>
              <input value={form.venue_address}
                     onChange={e => setForm(f => ({ ...f, venue_address: e.target.value }))}
                     placeholder="Full address" className={inp} style={is} />
            </div>
            <div>
              <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Invitation Message</label>
              <textarea value={form.message}
                        onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                        rows={3} className={`${inp} resize-none`} style={is} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>RSVP Email</label>
                <input type="email" value={form.rsvp_email}
                       onChange={e => setForm(f => ({ ...f, rsvp_email: e.target.value }))}
                       placeholder="rsvp@example.com" className={inp} style={is} />
              </div>
              <div>
                <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>RSVP Phone</label>
                <input value={form.rsvp_phone}
                       onChange={e => setForm(f => ({ ...f, rsvp_phone: e.target.value }))}
                       placeholder="+94 77 …" className={inp} style={is} />
              </div>
            </div>
          </>
        )}

        {/* Style tab */}
        {tab === "style" && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                <Palette className="w-3.5 h-3.5" /> Card Template
              </p>
              <div className="space-y-2">
                {TEMPLATES.map(t => (
                  <button key={t.key} onClick={() => setForm(f => ({ ...f, template: t.key }))}
                          className="flex items-center gap-3 p-3 rounded-2xl border w-full text-left transition-all"
                          style={{
                            background: form.template === t.key ? "rgba(198,161,91,0.08)" : "rgba(255,255,255,0.03)",
                            borderColor: form.template === t.key ? "var(--gold)" : "rgba(255,255,255,0.08)",
                          }}>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0"
                         style={{ background: t.bg, border: t.border }}>{t.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs" style={{ color: form.template === t.key ? "var(--gold)" : "var(--text-primary)" }}>
                        {t.label}
                      </p>
                      <p className="text-[10px] mt-0.5" style={{ color: "var(--text-faint)" }}>
                        {t.particles.join(" ")}
                      </p>
                    </div>
                    {form.template === t.key && <Check className="w-4 h-4" style={{ color: "var(--gold)" }} />}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                <Type className="w-3.5 h-3.5" /> Font Style
              </p>
              <div className="grid grid-cols-2 gap-2">
                {FONT_STYLES.map(f => (
                  <button key={f.key} onClick={() => setCD({ fontStyle: f.key })}
                          className="p-3 rounded-xl border text-center transition-all"
                          style={{
                            background: cd.fontStyle === f.key ? "rgba(198,161,91,0.08)" : "rgba(255,255,255,0.03)",
                            borderColor: cd.fontStyle === f.key ? "var(--gold)" : "rgba(255,255,255,0.08)",
                          }}>
                    <p className="text-xl mb-1" style={{ fontFamily: f.fontFamily, color: "var(--text-primary)" }}>
                      {f.preview}
                    </p>
                    <p className="text-[10px] font-bold"
                       style={{ color: cd.fontStyle === f.key ? "var(--gold)" : "var(--text-faint)" }}>
                      {f.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Media tab */}
        {tab === "media" && (
          <div className="space-y-5">
            {/* Background image */}
            <div>
              <p className="text-xs font-bold mb-1 flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                <ImagePlus className="w-3.5 h-3.5" /> Background Image
              </p>
              <p className="text-[10px] mb-3" style={{ color: "var(--text-faint)" }}>
                Upload a photo blended with the template overlay. Max 3 MB.
              </p>
              <input ref={bgRef} type="file" accept="image/*" className="hidden"
                     onChange={e => handleImg(e, "bgImage")} />
              {cd.bgImage ? (
                <div className="relative rounded-2xl overflow-hidden" style={{ height: "140px" }}>
                  <img src={cd.bgImage} alt="bg" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center gap-2"
                       style={{ background: "rgba(0,0,0,0.4)" }}>
                    <button onClick={() => bgRef.current?.click()}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                            style={{ background: "rgba(255,255,255,0.2)" }}>Change</button>
                    <button onClick={() => setCD({ bgImage: null })}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold"
                            style={{ background: "rgba(239,68,68,0.7)", color: "#fff" }}>Remove</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => bgRef.current?.click()}
                        className="w-full py-8 rounded-2xl border-2 border-dashed flex flex-col items-center gap-2 transition hover:border-(--gold)"
                        style={{ borderColor: "rgba(255,255,255,0.15)", color: "var(--text-faint)" }}>
                  <ImagePlus className="w-8 h-8" style={{ color: "var(--gold)" }} />
                  <p className="text-xs font-bold">Click to upload background</p>
                  <p className="text-[10px]">JPG, PNG · Max 3 MB</p>
                </button>
              )}
            </div>
            {/* Couple photo */}
            <div>
              <p className="text-xs font-bold mb-1 flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                <User2 className="w-3.5 h-3.5" /> Couple Photo
              </p>
              <p className="text-[10px] mb-3" style={{ color: "var(--text-faint)" }}>
                Shown as circular portrait at the top of the card.
              </p>
              <input ref={photoRef} type="file" accept="image/*" className="hidden"
                     onChange={e => handleImg(e, "couplePhoto")} />
              {cd.couplePhoto ? (
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 shrink-0"
                       style={{ borderColor: "var(--gold)" }}>
                    <img src={cd.couplePhoto} alt="couple" className="w-full h-full object-cover" />
                  </div>
                  <div className="space-y-2">
                    <button onClick={() => photoRef.current?.click()}
                            className="block w-full px-3 py-1.5 rounded-xl text-xs font-bold border text-left"
                            style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>
                      Change Photo
                    </button>
                    <button onClick={() => setCD({ couplePhoto: null })}
                            className="block w-full px-3 py-1.5 rounded-xl text-xs font-bold text-left"
                            style={{ background: "rgba(239,68,68,0.15)", color: "#f87171" }}>
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => photoRef.current?.click()}
                        className="w-full py-6 rounded-2xl border-2 border-dashed flex flex-col items-center gap-2 transition hover:border-(--gold)"
                        style={{ borderColor: "rgba(255,255,255,0.15)", color: "var(--text-faint)" }}>
                  <User2 className="w-7 h-7" style={{ color: "var(--gold)" }} />
                  <p className="text-xs font-bold">Upload couple photo</p>
                  <p className="text-[10px]">Will appear as circular portrait</p>
                </button>
              )}
            </div>
          </div>
        )}

        </div>

        {/* Footer */}
        <div className="flex gap-3 pt-4 mt-2 border-t" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <button onClick={onCancel}
                  className="flex-1 py-3 rounded-xl text-sm font-bold border"
                  style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>
            Cancel
          </button>
          {tabIndex < tabs.length - 1 ? (
            <button onClick={() => setTab(tabs[tabIndex + 1].k)}
                    className="flex-1 py-3 rounded-xl text-sm font-black text-white"
                    style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
              Next: {tabs[tabIndex + 1].l} →
            </button>
          ) : (
            <button onClick={() => onSave(form)} disabled={saving}
                    className="flex-1 py-3 rounded-xl text-sm font-black text-white disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
              {saving ? "Saving…" : "💾 Save Card"}
            </button>
          )}
        </div>
      </div>

      {/* Live preview column — always visible, updates as you type */}
      <div className="lg:w-[300px] shrink-0">
        <div className="sticky top-0">
          <p className="flex items-center gap-1.5 mb-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
            <Sparkles className="w-3 h-3" style={{ color: "var(--gold)" }} /> Live Preview
          </p>
          <CardPreview card={form} />
        </div>
      </div>
    </div>
  );
}

// ── ShareDialog ───────────────────────────────────────────────────────
function ShareDialog({ card, onClose }: { card: DigitalWeddingCard; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/proposal_consent/marriage_seeker/wedding-card/share/${card.share_token}`;
  const copy = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.8)" }} onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl border p-6 shadow-2xl"
           style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5" style={{ color: "var(--gold)" }} />
            <h3 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>Share Card</h3>
          </div>
          <button onClick={onClose} style={{ color: "var(--text-faint)" }}><X className="w-5 h-5" /></button>
        </div>
        <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
          Share this link with your guests.
        </p>
        <div className="flex gap-2">
          <input readOnly value={shareUrl}
                 className="flex-1 px-3 py-2 rounded-xl text-xs outline-none border"
                 style={{ background: "rgba(255,255,255,0.05)", color: "var(--text-faint)", borderColor: "rgba(255,255,255,0.1)" }} />
          <button onClick={copy}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shrink-0"
                  style={{ background: copied ? "#166534" : "linear-gradient(135deg,#651D32,#8b2a47)" }}>
            {copied ? <><Check className="w-3.5 h-3.5" /> Copied!</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
          </button>
        </div>
        <a href={shareUrl} target="_blank" rel="noopener noreferrer"
           className="flex items-center justify-center gap-2 mt-3 py-2.5 rounded-xl text-sm font-bold border"
           style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>
          <ExternalLink className="w-4 h-4" /> Open Preview
        </a>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────
export default function WeddingCardPage() {
  const [cards, setCards] = useState<DigitalWeddingCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCard, setEditingCard] = useState<DigitalWeddingCard | null>(null);
  const [sharingCard, setSharingCard] = useState<DigitalWeddingCard | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    listWeddingCards().then(setCards).finally(() => setLoading(false));
  }, []);

  async function handleSave(data: CardFormData) {
    setSaving(true);
    try {
      if (editingCard) {
        const updated = await updateWeddingCard(editingCard.id, data);
        setCards(prev => prev.map(c => c.id === updated.id ? updated : c));
      } else {
        const created = await createWeddingCard(data);
        setCards(prev => [created, ...prev]);
      }
      setShowForm(false);
      setEditingCard(null);
    } catch {}
    finally { setSaving(false); }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this card?")) return;
    setDeletingId(id);
    try {
      await deleteWeddingCard(id);
      setCards(prev => prev.filter(c => c.id !== id));
    } catch {}
    setDeletingId(null);
  }

  async function handleDownload(card: DigitalWeddingCard) {
    const el = document.getElementById(`card-print-${card.id}`);
    if (!el) return;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const jsPDF = (await import("jspdf")).default;
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: null });
      const pdf = new jsPDF("p", "mm", "a5");
      pdf.addImage(
        canvas.toDataURL("image/png"), "PNG",
        0, 0,
        pdf.internal.pageSize.getWidth(),
        pdf.internal.pageSize.getHeight(),
      );
      pdf.save(`${card.bride_name || "bride"}-${card.groom_name || "groom"}-invitation.pdf`);
    } catch (e) {
      console.error("Download failed", e);
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
               style={{ background: "rgba(198,161,91,0.12)" }}>
            <Heart className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <div>
            <h1 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Digital Wedding Card</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Create beautiful, shareable wedding invitations
            </p>
          </div>
        </div>
        <button onClick={() => { setEditingCard(null); setShowForm(true); }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
          <Plus className="w-4 h-4" /> Create Card
        </button>
      </div>

      {/* Empty state — hero with a real live sample card as the centerpiece */}
      {!loading && cards.length === 0 && (
        <div className="relative overflow-hidden rounded-3xl"
             style={{ background: "linear-gradient(135deg,#1a0a10,#2d0d1a 55%,#1a0a10)", border: "1px solid rgba(198,161,91,0.25)" }}>
          {/* Decorative glow blobs */}
          <div className="absolute rounded-full pointer-events-none -top-24 -left-24 w-72 h-72"
               style={{ background: "radial-gradient(circle,rgba(198,161,91,0.25),transparent 70%)" }} />
          <div className="absolute rounded-full pointer-events-none -bottom-24 -right-24 w-72 h-72"
               style={{ background: "radial-gradient(circle,rgba(139,42,71,0.35),transparent 70%)" }} />

          <div className="relative grid grid-cols-1 gap-10 p-8 md:p-10 lg:grid-cols-2 lg:items-center">
            {/* Copy + features + CTA */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full text-[10px] font-black uppercase tracking-wider"
                   style={{ background: "rgba(198,161,91,0.15)", color: "var(--gold)" }}>
                <Sparkles className="w-3 h-3" /> New · Free for every couple
              </div>
              <h2 className="mb-3 text-3xl font-black leading-tight md:text-4xl" style={{ color: "#fff" }}>
                Your love story,{" "}
                <span style={{ background: "linear-gradient(135deg,#f5e6d0,var(--gold))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  beautifully invited
                </span>
              </h2>
              <p className="mb-6 text-sm leading-relaxed" style={{ color: "rgba(245,230,208,0.75)" }}>
                Upload a photo, add your details, and pick a template — your guests get a shareable
                digital invitation in minutes, with a printable PDF ready whenever you need it.
              </p>

              <div className="grid grid-cols-2 gap-3 mb-7">
                {[
                  ["🖼️", "Your Own Photo", "Upload a background image", "#c6a15b"],
                  ["👫", "Couple Portrait", "Circular photo on the card", "#e2a8b8"],
                  ["✨", "Live Animations", "Floating particles per style", "#a78bfa"],
                  ["📥", "PDF Download", "Print-ready invitation", "#4ade80"],
                ].map(([icon, title, desc, color]) => (
                  <div key={title as string}
                       className="p-3 transition-all rounded-2xl hover:-translate-y-0.5"
                       style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div className="flex items-center justify-center w-8 h-8 mb-2 text-base rounded-xl"
                         style={{ background: `${color}22` }}>
                      {icon}
                    </div>
                    <p className="text-xs font-bold mb-0.5" style={{ color: "#fff" }}>{title}</p>
                    <p className="text-[11px] leading-snug" style={{ color: "rgba(245,230,208,0.55)" }}>{desc}</p>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowForm(true)}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-black text-white transition-transform hover:scale-105"
                      style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)", boxShadow: "0 8px 24px rgba(101,29,50,0.4)" }}>
                <Sparkles className="w-4 h-4" /> Create Your First Card
              </button>
            </div>

            {/* Live sample card — the actual component, not a mockup */}
            <div className="relative max-w-xs mx-auto w-full">
              <div className="absolute -inset-4 rounded-[2rem] opacity-60 blur-2xl pointer-events-none"
                   style={{ background: "linear-gradient(135deg,var(--gold),#8b2a47)" }} />
              <div className="relative transition-transform rotate-1 hover:rotate-0">
                <CardPreview
                  card={{
                    bride_name: "Your Name",
                    groom_name: "Partner's Name",
                    template: "royal",
                    venue: "Your Venue",
                    message: "Two hearts, one beautiful beginning.",
                  }}
                  placeholderDates
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1].map(i => (
            <div key={i} className="h-64 rounded-3xl animate-pulse"
                 style={{ background: "rgba(255,255,255,0.04)" }} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map(card => {
            const tmpl = getTemplate(card.template);
            return (
              <div key={card.id} className="rounded-3xl border overflow-hidden"
                   style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}>
                <div id={`card-print-${card.id}`} className="p-4">
                  <CardPreview card={card} />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-t"
                     style={{ borderColor: "rgba(255,255,255,0.08)" }}>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate" style={{ color: "var(--text-primary)" }}>
                      {card.bride_name || "Bride"} &amp; {card.groom_name || "Groom"}
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-faint)" }}>{tmpl.label}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => { setEditingCard(card); setShowForm(true); }}
                            title="Edit"
                            className="p-2 rounded-xl transition hover:bg-white/5"
                            style={{ color: "var(--text-muted)" }}>
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setSharingCard(card)}
                            title="Share"
                            className="p-2 rounded-xl transition hover:bg-white/5"
                            style={{ color: "var(--gold)" }}>
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDownload(card)}
                            title="Download PDF"
                            className="p-2 rounded-xl transition hover:bg-white/5"
                            style={{ color: "#4ade80" }}>
                      <Download className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(card.id)}
                            disabled={deletingId === card.id}
                            title="Delete"
                            className="p-2 rounded-xl transition hover:bg-white/5 disabled:opacity-50"
                            style={{ color: "#f87171" }}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
             style={{ background: "rgba(0,0,0,0.8)" }}
             onClick={() => { setShowForm(false); setEditingCard(null); }}>
          <div className="w-full max-w-lg lg:max-w-3xl rounded-3xl border p-6 shadow-2xl overflow-y-auto"
               style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)", maxHeight: "94vh" }}
               onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" style={{ color: "var(--gold)" }} />
                <h3 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>
                  {editingCard ? "Edit Card" : "Create Wedding Card"}
                </h3>
              </div>
              <button onClick={() => { setShowForm(false); setEditingCard(null); }}
                      style={{ color: "var(--text-faint)" }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <CardForm
              initial={editingCard ?? undefined}
              onSave={handleSave}
              onCancel={() => { setShowForm(false); setEditingCard(null); }}
              saving={saving}
            />
          </div>
        </div>
      )}

      {sharingCard && <ShareDialog card={sharingCard} onClose={() => setSharingCard(null)} />}
    </div>
  );
}
