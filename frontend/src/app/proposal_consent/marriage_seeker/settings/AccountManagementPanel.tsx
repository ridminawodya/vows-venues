"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";

import {
  ContactInfo,
  getContactInfo,
  updateContactInfo,
  deactivateAccount,
  deleteAccount,
} from "../lib/settingsApi";

function PasswordConfirmModal({
  title,
  message,
  confirmLabel,
  danger,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: (password: string) => void;
}) {
  const [password, setPassword] = useState("");

  return (
    <div className="fixed inset-0 bg-[#220a1b]/55 backdrop-blur-[6px] flex items-center justify-center p-4 z-[100]">
      <div className="w-full max-w-sm p-6 border shadow-2xl rounded-2xl border-white/20" style={{ background: "var(--bg-alert-grad)" }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ background: danger ? "rgba(251, 113, 133, 0.16)" : "var(--gold-soft)" }}>
            <ShieldAlert className="w-5 h-5" style={{ color: danger ? "var(--danger)" : "var(--gold)" }} />
          </div>
          <h4 className="text-base font-black tracking-wider uppercase" style={{ color: "var(--text-primary)" }}>{title}</h4>
        </div>
        <p className="mb-4 text-base font-medium leading-relaxed" style={{ color: "var(--text-muted)" }}>{message}</p>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="w-full mb-2 px-4 py-2.5 rounded-xl text-base border border-white/10 outline-none"
          style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
        />
        {error && <p className="mb-3 text-sm font-bold" style={{ color: "var(--danger)" }}>{error}</p>}
        <div className="flex gap-2 mt-2">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 text-base font-bold border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(password)}
            disabled={busy || !password}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-base font-bold rounded-xl shadow hover:opacity-90 transition-colors disabled:opacity-50"
            style={{ background: danger ? "var(--danger)" : "var(--purple)", color: "white" }}
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AccountManagementPanel() {
  const router = useRouter();
  const [contact, setContact] = useState<ContactInfo | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  const [modal, setModal] = useState<"deactivate" | "delete" | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await getContactInfo();
        setContact(data);
        setEmail(data.email);
        setPhone(data.phone);
      } catch (err) {
        console.error("Failed to load contact info", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const emailChanged = contact ? email !== contact.email : false;

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    setSaved(false);
    try {
      const payload: { email?: string; phone?: string; current_password?: string } = { phone };
      if (emailChanged) {
        payload.email = email;
        payload.current_password = currentPassword;
      }
      const updated = await updateContactInfo(payload);
      setContact(updated);
      setEmail(updated.email);
      setCurrentPassword("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      const data = err?.response?.data;
      const msg =
        data?.current_password?.[0] || data?.email?.[0] || data?.detail || "Couldn't save your contact info.";
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (password: string) => {
    setModalBusy(true);
    setModalError("");
    try {
      if (modal === "deactivate") {
        await deactivateAccount(password);
      } else if (modal === "delete") {
        await deleteAccount(password);
      }
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      router.push("/registration/login");
    } catch (err: any) {
      setModalError(err?.response?.data?.password?.[0] || "Something went wrong.");
    } finally {
      setModalBusy(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-base" style={{ color: "var(--text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
          Update Contact Info
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
              style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
              style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
            />
          </div>
        </div>
        {emailChanged && (
          <div className="mt-3">
            <label className="block mb-1 text-sm font-bold" style={{ color: "var(--text-muted)" }}>
              Current password (required to change email)
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full sm:w-1/2 px-3 py-2.5 rounded-xl text-base border border-white/10 outline-none"
              style={{ background: "var(--bg-input)", color: "var(--text-primary)" }}
            />
          </div>
        )}
        {saveError && <p className="mt-2 text-sm font-bold" style={{ color: "var(--danger)" }}>{saveError}</p>}
        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
          style={{ background: "var(--purple)", color: "white" }}
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      <div className="pt-4 border-t border-white/10">
        <p className="mb-3 text-sm font-black uppercase tracking-wider" style={{ color: "var(--text-faint)" }}>
          Account Actions
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => setModal("deactivate")}
            className="px-4 py-2.5 rounded-xl text-sm font-bold border border-white/10 hover:bg-white/5"
            style={{ color: "var(--text-primary)" }}
          >
            Deactivate Account
          </button>
          <button
            onClick={() => setModal("delete")}
            className="px-4 py-2.5 rounded-xl text-sm font-bold"
            style={{ background: "rgba(251, 113, 133, 0.16)", color: "var(--danger)" }}
          >
            Delete Account Permanently
          </button>
        </div>
      </div>

      {modal && (
        <PasswordConfirmModal
          title={modal === "deactivate" ? "Deactivate Account" : "Delete Account"}
          message={
            modal === "deactivate"
              ? "Your profile will be hidden from other members until you log back in. Enter your password to confirm."
              : "This permanently deletes your account and all associated data. This cannot be undone. Enter your password to confirm."
          }
          confirmLabel={modal === "deactivate" ? "Deactivate" : "Delete Permanently"}
          danger={modal === "delete"}
          busy={modalBusy}
          error={modalError}
          onCancel={() => {
            setModal(null);
            setModalError("");
          }}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
}
