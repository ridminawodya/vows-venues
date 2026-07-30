"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Plus, Trash2, MessageSquareText, Briefcase, HeartHandshake, Wallet, ClipboardList, Sparkles, ListChecks, Users, X } from "lucide-react";
import { Engagement, ChecklistItem } from "@/lib/engagementApi";

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const VENDOR_GRADIENT = "linear-gradient(120deg, #C6A15B 0%, #8B6F3D 100%)";
const COUPLE_GRADIENT = "linear-gradient(120deg, #7A2740 0%, #4E1626 100%)";

// This panel deliberately ignores the surrounding page's light/dark theme —
// it's a self-contained card on both the cream vendor dashboard and the
// couple's dashboard: a colored gradient header (white text) over a light
// body (dark text), so it always reads the same regardless of which page
// embeds it. Note it therefore can't use Tailwind's `text-white*`
// utilities: `.vv-page .text-white(/80|/70|/50)` is forced back to the
// (dark) theme text color with !important there, so every text color here
// goes through inline styles instead.
const WHITE = "#fff";
const WHITE_90 = "rgba(255,255,255,0.9)";

const BODY_BG = "#F7F2E9";
const DARK = "#000";
const DARK_70 = "rgba(0,0,0,0.7)";
const DARK_50 = "rgba(0,0,0,0.6)";
const DARK_40 = "rgba(0,0,0,0.45)";

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.2)" }}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: WHITE_90 }} />
      </div>
      <span className="text-[11px] font-black shrink-0" style={{ color: WHITE_90 }}>{total > 0 ? `${done}/${total}` : "—"}</span>
    </div>
  );
}

interface Row {
  key: string;
  title: string;
  done: boolean;
  subtitle?: string;
  icon: React.ElementType;
  clickable: boolean;
  busy: boolean;
  onClick?: () => void;
  onDelete?: () => void;
  comment?: string;
  canComment?: boolean;
  onSaveComment?: (comment: string) => void;
}

/** A note on a task — the vendor is the only one who can write it (there's
 * no chat between the two sides, this is the closest thing); the couple
 * only ever reads it. */
function CommentBlock({ row }: { row: Row }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(row.comment || "");

  if (!row.canComment) {
    return row.comment ? (
      <p className="text-xs mt-1.5 flex items-start gap-1 italic" style={{ color: DARK_50 }}>
        <MessageSquareText className="w-3 h-3 mt-0.5 shrink-0" /> {row.comment}
      </p>
    ) : null;
  }

  const save = () => {
    row.onSaveComment?.(draft.trim());
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="mt-1.5 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          onBlur={save}
          placeholder="Add a note…"
          className="flex-1 min-w-0 px-2 py-1 rounded-lg text-xs outline-none"
          style={{ background: "rgba(0,0,0,0.05)", color: DARK, border: "1px solid rgba(0,0,0,0.15)" }}
        />
      </div>
    );
  }

  return (
    <button
      onClick={(e) => { e.stopPropagation(); setEditing(true); }}
      className="mt-1.5 text-xs flex items-center gap-1 italic"
      style={{ color: row.comment ? DARK_50 : "rgba(0,0,0,0.35)" }}
    >
      <MessageSquareText className="w-3 h-3 shrink-0" /> {row.comment || "Add a note…"}
    </button>
  );
}

/** Compact, interactive row — used for the viewer's own to-do list, where
 * ticking/paying/deleting actually happens. */
function TodoRow({ row }: { row: Row }) {
  const Icon = row.icon;
  const doneBg = "#EFFBF3";
  const doneBorder = "rgba(34,197,94,0.35)";
  const idleBg = "#FFFFFF";
  const idleBorder = "rgba(0,0,0,0.08)";

  return (
    <li
      onClick={row.clickable ? row.onClick : undefined}
      className="group relative flex items-start gap-3 p-3.5 pl-4 rounded-2xl border overflow-hidden transition-all"
      style={{
        background: row.done ? doneBg : idleBg,
        borderColor: row.done ? doneBorder : idleBorder,
        boxShadow: row.done ? "0 2px 8px rgba(34,197,94,0.12)" : "0 2px 6px rgba(0,0,0,0.05)",
        cursor: row.clickable ? "pointer" : "default",
        opacity: row.busy ? 0.55 : 1,
      }}
      onMouseEnter={(e) => { if (row.clickable) e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,0,0,0.1)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = row.done ? "0 2px 8px rgba(34,197,94,0.12)" : "0 2px 6px rgba(0,0,0,0.05)"; }}
    >
      <span
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ background: row.done ? "#22c55e" : "rgba(0,0,0,0.08)" }}
      />
      <span
        className="flex items-center justify-center w-8 h-8 rounded-full shrink-0"
        style={{ background: row.done ? "rgba(34,197,94,0.18)" : "rgba(0,0,0,0.06)" }}
      >
        {row.done ? (
          <CheckCircle2 className="w-5 h-5" style={{ color: "#16a34a" }} />
        ) : row.clickable ? (
          <Circle className="w-5 h-5" style={{ color: DARK_70 }} />
        ) : (
          <Icon className="w-4 h-4" style={{ color: DARK_40 }} />
        )}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p
            className="text-sm font-semibold truncate"
            style={{ color: DARK, textDecoration: row.done ? "line-through" : "none", opacity: row.done ? 0.65 : 1 }}
          >
            {row.title}
          </p>
          {row.done && (
            <span
              className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide"
              style={{ background: "#22c55e", color: "#fff" }}
            >
              ✓ Completed
            </span>
          )}
        </div>
        {row.subtitle && (
          <p className="text-xs mt-0.5" style={{ color: DARK_50 }}>{row.busy ? "Saving…" : row.subtitle}</p>
        )}
        <CommentBlock row={row} />
      </div>
      {row.onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); row.onDelete!(); }}
          disabled={row.busy}
          className="shrink-0 p-1.5 rounded-lg opacity-40 group-hover:opacity-100 transition-opacity disabled:opacity-40"
          style={{ color: DARK_50 }}
          title="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </li>
  );
}

/** Larger, mostly read-only card — used to show the *other* side's progress.
 * Not clickable to tick (only the responsible party can do that, in their
 * own to-do list), but still deletable if the viewer is the one who added
 * it — you can ask for something and take it back, but not un-tick their work. */
function ProgressCard({ row }: { row: Row }) {
  const Icon = row.icon;
  return (
    <div
      className="relative p-5 rounded-3xl border overflow-hidden"
      style={{
        background: row.done ? "#EFFBF3" : "#FFFFFF",
        borderColor: row.done ? "rgba(34,197,94,0.35)" : "rgba(0,0,0,0.08)",
        boxShadow: row.done ? "0 4px 16px rgba(34,197,94,0.14)" : "0 4px 16px rgba(0,0,0,0.06)",
        opacity: row.busy ? 0.55 : 1,
      }}
    >
      <span
        className="absolute left-0 top-0 bottom-0 w-1.5"
        style={{ background: row.done ? "#22c55e" : "rgba(0,0,0,0.1)" }}
      />
      <div className="flex items-start justify-between gap-2 mb-3">
        <span
          className="flex items-center justify-center w-10 h-10 rounded-full shrink-0"
          style={{ background: row.done ? "rgba(34,197,94,0.18)" : "rgba(0,0,0,0.06)" }}
        >
          {row.done ? <CheckCircle2 className="w-5 h-5" style={{ color: "#16a34a" }} /> : <Icon className="w-5 h-5" style={{ color: DARK_40 }} />}
        </span>
        {row.onDelete && (
          <button
            onClick={(e) => { e.stopPropagation(); row.onDelete!(); }}
            disabled={row.busy}
            className="p-1.5 rounded-lg opacity-40 hover:opacity-100 transition-opacity disabled:opacity-40"
            style={{ color: DARK_50 }}
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      <p
        className="text-sm font-bold leading-snug"
        style={{ color: DARK, textDecoration: row.done ? "line-through" : "none", opacity: row.done ? 0.65 : 1 }}
      >
        {row.title}
      </p>
      {row.subtitle && <p className="text-xs mt-1" style={{ color: DARK_50 }}>{row.subtitle}</p>}
      <CommentBlock row={row} />
      <span
        className="inline-block mt-3 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide"
        style={{
          background: row.done ? "#22c55e" : "rgba(0,0,0,0.06)",
          color: row.done ? "#fff" : DARK_50,
        }}
      >
        {row.done ? "✓ Completed" : "Pending"}
      </span>
    </div>
  );
}

function AddRow({ placeholder, gradient, onAdd }: { placeholder: string; gradient: string; onAdd: (title: string) => Promise<void> | void }) {
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    const title = draft.trim();
    if (!title) return;
    setAdding(true);
    try {
      await onAdd(title);
      setDraft("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex items-center gap-2 pt-1">
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        placeholder={placeholder}
        className="flex-1 px-3 py-2 rounded-lg text-sm outline-none placeholder:text-black placeholder:opacity-100"
        style={{ background: "rgba(0,0,0,0.045)", color: DARK, border: "1px solid rgba(0,0,0,0.12)" }}
      />
      <button
        onClick={handleAdd}
        disabled={adding || !draft.trim()}
        className="p-2 rounded-lg disabled:opacity-40 shrink-0"
        style={{ background: gradient, color: WHITE }}
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

/** Opens when the couple taps the system "share your requirements" item —
 * asks for the info the vendor actually needs (how many guests, anything
 * else relevant) instead of letting them tick the box with nothing attached. */
function RequirementsModal({
  item,
  categoryLabel,
  vendorName,
  defaultGuestCount,
  submitting,
  onCancel,
  onSubmit,
}: {
  item: ChecklistItem;
  categoryLabel: string;
  vendorName: string;
  defaultGuestCount?: number | null;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (guestCount: number, notes: string) => void;
}) {
  // Prefer what was already submitted for this specific vendor item; failing
  // that, prefill from the guest count already given on the wedding
  // requirement form — the couple only has to type it once, but can still
  // override it here if this vendor's headcount differs.
  const prefillGuestCount = item.guest_count ?? defaultGuestCount ?? null;
  const [guestCount, setGuestCount] = useState(prefillGuestCount ? String(prefillGuestCount) : "");
  const [notes, setNotes] = useState(item.details_notes || "");
  const [error, setError] = useState<string | null>(null);
  const isPrefilledFromForm = !item.guest_count && !!defaultGuestCount;

  const handleSubmit = () => {
    const n = parseInt(guestCount, 10);
    if (!guestCount || isNaN(n) || n <= 0) {
      setError("Enter how many guests are coming.");
      return;
    }
    setError(null);
    onSubmit(n, notes.trim());
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-6 py-5" style={{ background: COUPLE_GRADIENT }}>
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-white">Share Your Requirements</h3>
            <p className="mt-1 text-xs text-white/80">
              Tell {vendorName} what you need for {categoryLabel.toLowerCase()}.
            </p>
          </div>
          <button onClick={onCancel} className="shrink-0 text-white/80 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              How many guests are coming? *
            </label>
            <div className="relative">
              <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="number"
                min="1"
                inputMode="numeric"
                placeholder="e.g., 150"
                value={guestCount}
                onChange={(e) => { setGuestCount(e.target.value); setError(null); }}
                className={`w-full rounded-xl border px-3 py-2.5 pl-9 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258] ${error ? "border-rose-400" : "border-zinc-300"}`}
              />
            </div>
            {error ? (
              <p className="mt-1 text-xs text-rose-500">{error}</p>
            ) : isPrefilledFromForm ? (
              <p className="mt-1 text-xs text-zinc-400">Prefilled from your wedding requirement form — change it if it's different for this vendor.</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Anything else related to this service
            </label>
            <textarea
              rows={4}
              placeholder="Dietary restrictions, preferred style, must-haves, timing…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-xl border border-zinc-300 px-3 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-[#8A4258]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-[#7A2740] to-[#651D32] px-5 py-2 text-xs font-bold text-white shadow-[0_8px_24px_rgba(101,29,50,0.28)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? "Submitting…" : "Submit Requirements"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChecklistSection({
  title,
  icon: Icon,
  gradient,
  layout,
  done,
  total,
  emptyText,
  rows,
  addRow,
}: {
  title: string;
  icon: React.ElementType;
  gradient: string;
  layout: "cards" | "list";
  done: number;
  total: number;
  emptyText: string;
  rows: Row[];
  addRow?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl overflow-hidden border" style={{ borderColor: BODY_BG, boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
      <div className="p-5" style={{ background: gradient }}>
        <div className="flex items-center gap-2 mb-2">
          <Icon className="w-5 h-5" style={{ color: WHITE }} />
          <h3 className="text-base font-black tracking-tight" style={{ color: WHITE }}>{title}</h3>
        </div>
        <ProgressBar done={done} total={total} />
      </div>
      <div className="p-4 space-y-3" style={{ background: BODY_BG }}>
        {total === 0 ? (
          <p className="text-sm px-1 py-2" style={{ color: DARK }}>{emptyText}</p>
        ) : layout === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rows.map((row) => <ProgressCard key={row.key} row={row} />)}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {rows.map((row) => <TodoRow key={row.key} row={row} />)}
          </ul>
        )}
        {addRow}
      </div>
    </div>
  );
}

/**
 * Each side sees the checklist asymmetrically: the *other* party's progress
 * is shown as a grid of larger, mostly read-only cards (you're watching
 * their work, not doing it), while your *own* items are a compact,
 * interactive to-do list (tick tasks, pay, delete). Only the vendor can add
 * checklist items — they're the one running the job — and only the vendor
 * can leave a comment on a task; the couple can just read it. There's no
 * direct chat between the two sides, so this and the offer/customization
 * notes are the whole communication surface.
 */
export default function EngagementChecklist({
  engagement,
  viewerRole,
  onToggleItem,
  onAddItem,
  onDeleteItem,
  onSaveComment,
  onPay,
  onCompleteMilestone,
  onSubmitDetails,
  defaultGuestCount,
  busyKey,
}: {
  engagement: Engagement;
  viewerRole: "couple" | "vendor";
  onToggleItem: (itemId: number) => void;
  onAddItem?: (title: string, responsible: "couple" | "vendor") => Promise<void> | void;
  onDeleteItem: (itemId: number) => void;
  onSaveComment?: (itemId: number, comment: string) => void;
  onPay?: (kind: "payment_advance" | "payment_balance") => void;
  onCompleteMilestone?: (milestoneId: number) => void;
  onSubmitDetails?: (itemId: number, guestCount: number, notes: string) => Promise<void> | void;
  defaultGuestCount?: number | null;
  busyKey?: string | null;
}) {
  const [detailsItem, setDetailsItem] = useState<ChecklistItem | null>(null);
  const [submittingDetails, setSubmittingDetails] = useState(false);

  const handleSubmitDetails = async (guestCount: number, notes: string) => {
    if (!detailsItem || !onSubmitDetails) return;
    setSubmittingDetails(true);
    try {
      await onSubmitDetails(detailsItem.id, guestCount, notes);
      setDetailsItem(null);
    } finally {
      setSubmittingDetails(false);
    }
  };
  const vendorItems = engagement.checklist_items.filter((i) => i.responsible === "vendor");
  const coupleItems = engagement.checklist_items.filter((i) => i.responsible === "couple");
  const nextPendingMilestoneIndex = engagement.milestones.findIndex((m) => m.status === "pending");

  const vendorDone = vendorItems.filter((i) => i.is_done).length + engagement.milestones.filter((m) => m.status === "done").length;
  const vendorTotal = vendorItems.length + engagement.milestones.length;
  const coupleDone = coupleItems.filter((i) => i.is_done).length;
  const coupleTotal = coupleItems.length;

  const itemIcon = (kind: ChecklistItem["kind"]) => (kind === "task" ? ClipboardList : Wallet);

  const canDelete = (item: ChecklistItem) => item.kind === "task" && item.added_by === viewerRole;
  // Only the vendor writes comments — on any task, theirs or the couple's.
  const canComment = (item: ChecklistItem) => item.kind === "task" && viewerRole === "vendor" && !!onSaveComment;

  const coupleRows: Row[] = coupleItems.map((item) => {
    const isPayment = item.kind !== "task";
    const needsDetails = item.requires_details && viewerRole === "couple" && !!onSubmitDetails;
    const canToggle = item.kind === "task" && viewerRole === "couple" && !item.requires_details;
    const canPay = isPayment && viewerRole === "couple" && !item.is_done && !!onPay;

    let subtitle: string | undefined;
    if (isPayment) {
      subtitle = item.is_done ? undefined : "Tap to pay";
    } else if (item.requires_details) {
      subtitle = item.is_done
        ? `${item.guest_count ?? "?"} guests${item.details_notes ? ` — ${item.details_notes}` : ""}`
        : "Tap to submit your requirements";
    } else if (canToggle) {
      subtitle = "Tap to tick off";
    }

    return {
      key: `couple-${item.id}`,
      title: item.title,
      done: item.is_done,
      subtitle,
      icon: itemIcon(item.kind),
      clickable: canToggle || canPay || needsDetails,
      busy: busyKey === `checklist-${item.id}`,
      onClick: needsDetails
        ? () => setDetailsItem(item)
        : canToggle
        ? () => onToggleItem(item.id)
        : canPay
        ? () => onPay!(item.kind as "payment_advance" | "payment_balance")
        : undefined,
      onDelete: canDelete(item) ? () => onDeleteItem(item.id) : undefined,
      comment: item.comment,
      canComment: canComment(item),
      onSaveComment: canComment(item) ? (comment: string) => onSaveComment!(item.id, comment) : undefined,
    };
  });

  const vendorMilestoneRows: Row[] = engagement.milestones.map((m, i) => ({
    key: `milestone-${m.id}`,
    title: m.title,
    done: m.status === "done",
    subtitle: m.status === "done" ? `Done ${formatDate(m.completed_at)}` : `Due ${formatDate(m.due_date)}`,
    icon: ClipboardList,
    clickable: !!onCompleteMilestone && m.status === "pending" && i === nextPendingMilestoneIndex,
    busy: busyKey === `milestone-${m.id}`,
    onClick: onCompleteMilestone ? () => onCompleteMilestone(m.id) : undefined,
  }));

  const vendorTaskRows: Row[] = vendorItems.map((item) => ({
    key: `vendor-${item.id}`,
    title: item.title,
    done: item.is_done,
    subtitle: viewerRole === "vendor" ? "Tap to tick off" : undefined,
    icon: ClipboardList,
    clickable: viewerRole === "vendor",
    busy: busyKey === `checklist-${item.id}`,
    onClick: () => onToggleItem(item.id),
    onDelete: canDelete(item) ? () => onDeleteItem(item.id) : undefined,
    comment: item.comment,
    canComment: canComment(item),
    onSaveComment: canComment(item) ? (comment: string) => onSaveComment!(item.id, comment) : undefined,
  }));

  const vendorRows = [...vendorMilestoneRows, ...vendorTaskRows];

  // Only the vendor authors checklist items — the couple never sees an
  // "add" box on either side of the split.
  const canAdd = viewerRole === "vendor" && !!onAddItem;

  const theirs = viewerRole === "couple"
    ? {
        title: "Vendor's Progress",
        icon: Briefcase,
        gradient: VENDOR_GRADIENT,
        done: vendorDone,
        total: vendorTotal,
        emptyText: "Nothing on the vendor's checklist yet.",
        rows: vendorRows,
        addPlaceholder: "Ask your vendor to do something…",
        addResponsible: "vendor" as const,
      }
    : {
        title: "Couple's Progress",
        icon: HeartHandshake,
        gradient: COUPLE_GRADIENT,
        done: coupleDone,
        total: coupleTotal,
        emptyText: "Nothing on the couple's checklist yet.",
        rows: coupleRows,
        addPlaceholder: "Ask the couple to do something…",
        addResponsible: "couple" as const,
      };

  const mine = viewerRole === "couple"
    ? {
        title: "Your To-Do List",
        icon: ListChecks,
        gradient: COUPLE_GRADIENT,
        done: coupleDone,
        total: coupleTotal,
        emptyText: "Nothing here yet.",
        rows: coupleRows,
        addPlaceholder: "Add your own to-do…",
        addResponsible: "couple" as const,
      }
    : {
        title: "Your To-Do List",
        icon: Sparkles,
        gradient: VENDOR_GRADIENT,
        done: vendorDone,
        total: vendorTotal,
        emptyText: "Nothing on your checklist yet.",
        rows: vendorRows,
        addPlaceholder: "Add a task for yourself…",
        addResponsible: "vendor" as const,
      };

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <ChecklistSection
        title={theirs.title}
        icon={theirs.icon}
        gradient={theirs.gradient}
        layout="cards"
        done={theirs.done}
        total={theirs.total}
        emptyText={theirs.emptyText}
        rows={theirs.rows}
        addRow={
          canAdd ? (
            <AddRow
              placeholder={theirs.addPlaceholder}
              gradient={theirs.gradient}
              onAdd={(title) => onAddItem(title, theirs.addResponsible)}
            />
          ) : undefined
        }
      />

      <ChecklistSection
        title={mine.title}
        icon={mine.icon}
        gradient={mine.gradient}
        layout="list"
        done={mine.done}
        total={mine.total}
        emptyText={mine.emptyText}
        rows={mine.rows}
        addRow={
          canAdd ? (
            <AddRow
              placeholder={mine.addPlaceholder}
              gradient={mine.gradient}
              onAdd={(title) => onAddItem(title, mine.addResponsible)}
            />
          ) : undefined
        }
      />

      {detailsItem && (
        <RequirementsModal
          item={detailsItem}
          categoryLabel={engagement.category.label}
          vendorName={engagement.agent.name}
          defaultGuestCount={defaultGuestCount}
          submitting={submittingDetails}
          onCancel={() => setDetailsItem(null)}
          onSubmit={handleSubmitDetails}
        />
      )}
    </div>
  );
}
