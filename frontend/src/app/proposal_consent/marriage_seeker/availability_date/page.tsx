"use client";

import { useEffect, useState, useCallback } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";

import {
  listWeddingEvents,
  createWeddingEvent,
  updateWeddingEvent,
  deleteWeddingEvent,
  type WeddingEvent,
  type WeddingEventType,
} from "../lib/weddingApi";
import {
  CalendarDays, Plus, CheckCircle2, AlertTriangle,
  Trash2, Edit3, X, Bell, ChevronDown, ChevronUp,
} from "lucide-react";

// ─── helpers ────────────────────────────────────────────────────────────────
function toKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function daysUntil(dateStr: string): number {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = fromKey(dateStr); target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}
function startOfWeek(d: Date): Date {
  const r = new Date(d); r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - r.getDay()); return r;
}
function endOfWeek(d: Date): Date {
  const r = startOfWeek(d); r.setDate(r.getDate() + 6); return r;
}

// ─── event type config ───────────────────────────────────────────────────────
const TYPE_CONFIG: Record<WeddingEventType, { label: string; emoji: string; color: string; dot: string }> = {
  wedding:        { label: "Wedding Day",          emoji: "💍", color: "#f43f5e", dot: "#f43f5e" },
  pre_shoot:      { label: "Pre-Shoot",            emoji: "📸", color: "#a78bfa", dot: "#a78bfa" },
  engagement:     { label: "Engagement",           emoji: "💞", color: "#fb923c", dot: "#fb923c" },
  registration:   { label: "Registration",         emoji: "📋", color: "#38bdf8", dot: "#38bdf8" },
  venue_booking:  { label: "Venue Booking",        emoji: "🏛️", color: "#4ade80", dot: "#4ade80" },
  dress_fitting:  { label: "Dress Fitting",        emoji: "👗", color: "#f472b6", dot: "#f472b6" },
  vendor_meeting: { label: "Vendor Meeting",       emoji: "🤝", color: "#fbbf24", dot: "#fbbf24" },
  custom:         { label: "Custom Event",         emoji: "📅", color: "var(--gold)", dot: "#c6a15b" },
};
const EVENT_TYPES = Object.keys(TYPE_CONFIG) as WeddingEventType[];

// ─── Countdown component ─────────────────────────────────────────────────────
function LiveCountdown({ targetDate }: { targetDate: string }) {
  const [diff, setDiff] = useState(0);
  useEffect(() => {
    const calc = () => {
      const now = new Date().getTime();
      const target = new Date(targetDate + "T00:00:00").getTime();
      setDiff(target - now);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [targetDate]);
  if (diff <= 0) return <span style={{ color: "#f87171" }}>Today or overdue</span>;
  const days = Math.floor(diff / 86_400_000);
  const hrs  = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1_000);
  return (
    <span className="font-mono text-xs" style={{ color: "var(--gold)" }}>
      {days}d {hrs}h {mins}m {secs}s
    </span>
  );
}

// ─── WeddingDayCountdown banner ───────────────────────────────────────────────
function WeddingDayBanner({ event }: { event: WeddingEvent }) {
  const days = daysUntil(event.event_date);
  return (
    <div className="rounded-3xl p-5 flex items-center gap-4"
         style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)", border: "1px solid rgba(198,161,91,0.3)" }}>
      <div className="text-4xl">💍</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold tracking-widest uppercase mb-0.5" style={{ color: "rgba(198,161,91,0.8)" }}>Wedding Countdown</p>
        <p className="text-lg font-black text-white truncate">{event.title}</p>
        <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.7)" }}>
          {new Date(event.event_date + "T00:00:00").toLocaleDateString("en-LK", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
      <div className="text-right shrink-0">
        {days > 0 ? (
          <>
            <p className="text-4xl font-black text-white">{days}</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>days to go</p>
            <LiveCountdown targetDate={event.event_date} />
          </>
        ) : days === 0 ? (
          <p className="text-xl font-black" style={{ color: "#fbbf24" }}>TODAY! 🎉</p>
        ) : (
          <p className="text-sm font-bold" style={{ color: "#4ade80" }}>Completed ✓</p>
        )}
      </div>
    </div>
  );
}

// ─── EventCard ────────────────────────────────────────────────────────────────
function EventCard({ event, onEdit, onDelete, onToggle }: {
  event: WeddingEvent;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const cfg = TYPE_CONFIG[event.event_type] ?? TYPE_CONFIG.custom;
  const days = daysUntil(event.event_date);
  const isOverdue = days < 0 && !event.is_completed;
  const isToday   = days === 0;
  const isSoon    = days >= 0 && days <= 3;

  return (
    <div className="flex items-start gap-3 p-4 rounded-2xl border transition-all"
         style={{ background: "var(--bg-card)", borderColor: isOverdue ? "rgba(239,68,68,0.3)" : isSoon ? "rgba(251,191,36,0.3)" : "rgba(255,255,255,0.08)" }}>
      {/* Color dot */}
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-lg"
           style={{ background: `${cfg.dot}18` }}>{cfg.emoji}</div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`text-sm font-bold truncate ${event.is_completed ? "line-through opacity-60" : ""}`}
               style={{ color: "var(--text-primary)" }}>{event.title}</p>
            <p className="text-xs mt-0.5" style={{ color: cfg.color }}>{cfg.label}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={onToggle} className="p-1.5 rounded-lg transition hover:bg-white/5" title="Mark complete">
              <CheckCircle2 className="w-4 h-4" style={{ color: event.is_completed ? "#4ade80" : "var(--text-faint)" }} />
            </button>
            <button onClick={onEdit} className="p-1.5 rounded-lg transition hover:bg-white/5"><Edit3 className="w-3.5 h-3.5" style={{ color: "var(--text-faint)" }} /></button>
            <button onClick={onDelete} className="p-1.5 rounded-lg transition hover:bg-white/5"><Trash2 className="w-3.5 h-3.5" style={{ color: "#f87171" }} /></button>
          </div>
        </div>

        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
          {new Date(event.event_date + "T00:00:00").toLocaleDateString("en-LK", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
        </p>

        {event.description && (
          <p className="text-xs mt-1 line-clamp-1" style={{ color: "var(--text-faint)" }}>{event.description}</p>
        )}

        {/* Countdown / status badges */}
        {!event.is_completed && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {isOverdue && (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(239,68,68,0.12)", color: "#f87171" }}>
                <AlertTriangle className="w-3 h-3" /> {Math.abs(days)}d overdue
              </span>
            )}
            {isToday && (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>
                🎉 Today!
              </span>
            )}
            {isSoon && !isToday && (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(251,191,36,0.1)", color: "#fbbf24" }}>
                <Bell className="w-3 h-3" /> In {days} day{days > 1 ? "s" : ""}
              </span>
            )}
            {days > 3 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: "rgba(255,255,255,0.06)", color: "var(--text-faint)" }}>
                {days}d away
              </span>
            )}
            {isSoon && <LiveCountdown targetDate={event.event_date} />}
          </div>
        )}
        {event.is_completed && (
          <span className="mt-2 inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: "rgba(34,197,94,0.1)", color: "#4ade80" }}>✓ Completed</span>
        )}
      </div>
    </div>
  );
}

// ─── EventForm modal ─────────────────────────────────────────────────────────
const emptyForm = { title: "", description: "", event_date: "", event_type: "custom" as WeddingEventType };

function EventFormModal({ initial, onSave, onClose, saving }: {
  initial?: typeof emptyForm;
  onSave: (d: typeof emptyForm) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState({ ...emptyForm, ...initial });
  const inputCls = "w-full px-4 py-3 rounded-xl text-sm outline-none border transition-all focus:border-[var(--gold)]";
  const inputStyle = { background: "rgba(255,255,255,0.05)", color: "var(--text-primary)", borderColor: "rgba(255,255,255,0.12)" } as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ background: "rgba(0,0,0,0.75)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border p-6 shadow-2xl"
           style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.1)" }}
           onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black" style={{ color: "var(--text-primary)" }}>
            {initial?.title ? "Edit Event" : "Add Event"}
          </h3>
          <button onClick={onClose} style={{ color: "var(--text-faint)" }}><X className="w-5 h-5" /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Event Title *</label>
            <input type="text" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
                   placeholder="e.g. Pre-Shoot Session" className={inputCls} style={inputStyle} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Date *</label>
              <input type="date" value={form.event_date}
                     onChange={(e) => setForm(f => ({ ...f, event_date: e.target.value }))}
                     className={inputCls} style={{ ...inputStyle, colorScheme: "dark" }} />
            </div>
            <div>
              <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Type</label>
              <select value={form.event_type} onChange={(e) => setForm(f => ({ ...f, event_type: e.target.value as WeddingEventType }))}
                      className={inputCls} style={inputStyle}>
                {EVENT_TYPES.map(t => (
                  <option key={t} value={t}>{TYPE_CONFIG[t].emoji} {TYPE_CONFIG[t].label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-1 text-xs font-bold" style={{ color: "var(--text-muted)" }}>Description (optional)</label>
            <textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                      rows={2} placeholder="Any notes…"
                      className={`${inputCls} resize-none`} style={inputStyle} />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-bold border"
                  style={{ borderColor: "rgba(255,255,255,0.12)", color: "var(--text-muted)" }}>Cancel</button>
          <button onClick={() => onSave(form)} disabled={saving || !form.title.trim() || !form.event_date}
                  className="flex-1 py-3 rounded-xl text-sm font-black text-white disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
            {saving ? "Saving…" : "Save Event"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function WeddingCalendarPage() {
  const [events, setEvents]     = useState<WeddingEvent[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<WeddingEvent | null>(null);
  const [month, setMonth] = useState(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const loaded = await listWeddingEvents();
      setEvents(loaded);
      // Auto-navigate to the first upcoming event's month
      const firstUpcoming = loaded.find(ev => daysUntil(ev.event_date) >= 0);
      if (firstUpcoming) {
        const d = fromKey(firstUpcoming.event_date);
        setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Calendar modifiers
  const eventDateMap: Record<string, WeddingEvent[]> = {};
  events.forEach(ev => { (eventDateMap[ev.event_date] ??= []).push(ev); });
  const eventDays = events.map(ev => fromKey(ev.event_date));

  // Sections
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const wkEnd = endOfWeek(today);
  const nextWkStart = new Date(wkEnd); nextWkStart.setDate(nextWkStart.getDate() + 1);
  const nextWkEnd = endOfWeek(nextWkStart);

  const overdueEvents = events.filter(ev => daysUntil(ev.event_date) < 0 && !ev.is_completed);
  const thisWeekEvents = events.filter(ev => {
    const d = daysUntil(ev.event_date);
    return d >= 0 && d <= 6 && !ev.is_completed;
  });
  const nextWeekEvents = events.filter(ev => {
    const d = daysUntil(ev.event_date);
    return d >= 7 && d <= 13 && !ev.is_completed;
  });
  const upcomingEvents = events.filter(ev => daysUntil(ev.event_date) > 13 && !ev.is_completed);
  const completedEvents = events.filter(ev => ev.is_completed);

  const weddingEvent = events.find(ev => ev.event_type === "wedding" && !ev.is_completed);

  async function handleSave(form: typeof emptyForm) {
    if (!form.title.trim() || !form.event_date) return;
    setSaving(true);
    try {
      if (editingEvent) {
        const updated = await updateWeddingEvent(editingEvent.id, form);
        setEvents(prev => prev.map(e => e.id === updated.id ? updated : e));
      } else {
        const created = await createWeddingEvent({ ...form, is_completed: false });
        setEvents(prev => [...prev, created]);
      }
    } catch {}
    finally { setSaving(false); setShowForm(false); setEditingEvent(null); }
  }

  async function handleDelete(id: number) {
    try { await deleteWeddingEvent(id); setEvents(prev => prev.filter(e => e.id !== id)); } catch {}
  }

  async function handleToggle(event: WeddingEvent) {
    try {
      const updated = await updateWeddingEvent(event.id, { is_completed: !event.is_completed });
      setEvents(prev => prev.map(e => e.id === updated.id ? updated : e));
    } catch {}
  }

  function openEdit(ev: WeddingEvent) {
    setEditingEvent(ev);
    setShowForm(true);
  }

  const [showCompleted, setShowCompleted] = useState(false);

  const EventSection = ({ title, evs, emptyMsg }: { title: string; evs: WeddingEvent[]; emptyMsg?: string }) => (
    evs.length > 0 ? (
      <div>
        <p className="text-xs font-black tracking-widest uppercase mb-2" style={{ color: "var(--text-faint)" }}>{title}</p>
        <div className="space-y-2">
          {evs.map(ev => (
            <EventCard key={ev.id} event={ev}
              onEdit={() => openEdit(ev)}
              onDelete={() => handleDelete(ev.id)}
              onToggle={() => handleToggle(ev)}
            />
          ))}
        </div>
      </div>
    ) : emptyMsg ? (
      <div>
        <p className="text-xs font-black tracking-widest uppercase mb-2" style={{ color: "var(--text-faint)" }}>{title}</p>
        <p className="text-xs px-3 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", color: "var(--text-faint)" }}>{emptyMsg}</p>
      </div>
    ) : null
  );

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
               style={{ background: "rgba(198,161,91,0.12)" }}>
            <CalendarDays className="w-5 h-5" style={{ color: "var(--gold)" }} />
          </div>
          <div>
            <h1 className="text-2xl font-black" style={{ color: "var(--text-primary)" }}>Wedding Calendar</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Plan and track every important date</p>
          </div>
        </div>
        <button
          onClick={() => { setEditingEvent(null); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg,#651D32,#8b2a47)" }}>
          <Plus className="w-4 h-4" /> Add Event
        </button>
      </div>

      {/* Wedding day countdown banner */}
      {weddingEvent && <WeddingDayBanner event={weddingEvent} />}

      {/* Overdue alerts */}
      {overdueEvents.length > 0 && (
        <div className="p-4 rounded-2xl" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
          <p className="text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-1.5"
             style={{ color: "#f87171" }}>
            <AlertTriangle className="w-3.5 h-3.5" /> {overdueEvents.length} overdue event{overdueEvents.length > 1 ? "s" : ""}
          </p>
          <div className="space-y-2">
            {overdueEvents.map(ev => (
              <EventCard key={ev.id} event={ev}
                onEdit={() => openEdit(ev)} onDelete={() => handleDelete(ev.id)} onToggle={() => handleToggle(ev)} />
            ))}
          </div>
        </div>
      )}

      {/* Calendar + event list */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Calendar */}
        <div className="rounded-3xl border p-4" style={{ background: "var(--bg-card)", borderColor: "rgba(255,255,255,0.08)" }}>
          {/* Inject dots for event days via style tag */}
          <style>{`
            .rdp { --rdp-cell-size: 44px; margin: 0; }
            .rdp-cell { padding: 2px; }
            .rdp-day {
              border-radius: 8px;
              font-size: 12px;
              font-weight: 600;
              color: var(--text-primary) !important;
              position: relative !important;
              overflow: visible !important;
              width: 38px !important;
              height: 38px !important;
            }
            .rdp-day_today { background: rgba(198,161,91,0.15) !important; color: var(--gold) !important; }
            .rdp-day_selected { background: rgba(101,29,50,0.6) !important; color: #fff !important; }
            .rdp-head_cell { color: var(--text-faint) !important; font-size: 11px; }
            .rdp-caption_label { color: var(--text-primary) !important; font-weight: 800; }
            .rdp-nav_button { color: var(--text-muted) !important; }

            /* Event dot — works in rdp v8/v9/v10 regardless of inner structure */
            .rdp-day_hasEvent {
              font-weight: 900 !important;
              background: rgba(198,161,91,0.12) !important;
              border-radius: 8px !important;
            }
            /* Selector for v10 where <button> IS .rdp-day */
            .rdp-day_hasEvent::after,
            /* Selector for v8/v9 where button is a child */
            .rdp-day_hasEvent button::after,
            .rdp-day_hasEvent > button::after {
              content: '';
              position: absolute;
              bottom: 3px;
              left: 50%;
              transform: translateX(-50%);
              width: 7px;
              height: 7px;
              border-radius: 50%;
              background: #C6A15B;
              box-shadow: 0 0 6px 1px rgba(198,161,91,0.7);
              pointer-events: none;
              z-index: 2;
            }
            /* Prevent double-dot in v8/v9 (button has its own ::after) */
            .rdp-day_hasEvent button { position: relative !important; overflow: visible !important; }
          `}</style>
          <DayPicker
            month={month}
            onMonthChange={setMonth}
            modifiers={{ hasEvent: eventDays }}
            modifiersClassNames={{ hasEvent: "rdp-day_hasEvent" }}
          />
          {/* Legend */}
          <div className="mt-3 pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            {EVENT_TYPES.slice(0, 4).map(t => (
              <div key={t} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ background: TYPE_CONFIG[t].dot }} />
                <span className="text-[10px]" style={{ color: "var(--text-faint)" }}>{TYPE_CONFIG[t].label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event list */}
        <div className="space-y-4 overflow-y-auto max-h-[480px] pr-1">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-20 rounded-2xl animate-pulse" style={{ background: "rgba(255,255,255,0.04)" }} />
              ))}
            </div>
          ) : (
            <>
              <EventSection title="This Week" evs={thisWeekEvents} emptyMsg="No events this week" />
              <EventSection title="Next Week" evs={nextWeekEvents} />
              <EventSection title="Upcoming" evs={upcomingEvents} />
              {events.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                  <div className="text-5xl">📅</div>
                  <p className="text-sm font-bold" style={{ color: "var(--text-muted)" }}>No events yet</p>
                  <p className="text-xs" style={{ color: "var(--text-faint)" }}>Click "Add Event" to start planning your wedding timeline</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Completed events (collapsible) */}
      {completedEvents.length > 0 && (
        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <button
            onClick={() => setShowCompleted(s => !s)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold"
            style={{ background: "rgba(34,197,94,0.06)", color: "#4ade80" }}>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {completedEvents.length} Completed Event{completedEvents.length > 1 ? "s" : ""}
            </span>
            {showCompleted ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showCompleted && (
            <div className="p-4 space-y-2">
              {completedEvents.map(ev => (
                <EventCard key={ev.id} event={ev}
                  onEdit={() => openEdit(ev)} onDelete={() => handleDelete(ev.id)} onToggle={() => handleToggle(ev)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <EventFormModal
          initial={editingEvent ? { title: editingEvent.title, description: editingEvent.description, event_date: editingEvent.event_date, event_type: editingEvent.event_type } : undefined}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingEvent(null); }}
          saving={saving}
        />
      )}
    </div>
  );
}
