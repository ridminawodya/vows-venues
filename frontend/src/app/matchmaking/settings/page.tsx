'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useState } from 'react';
import { useAuthStore } from '@/lib/auth';
import { profileApi } from '@/lib/api';
import { Settings, Shield, Bell, Key, Save, CheckCircle2 } from 'lucide-react';

export default function SettingsPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <SettingsContent />
      </AppLayout>
    </AuthGuard>
  );
}

function SettingsContent() {
  const { user } = useAuthStore();
  const [visibility, setVisibility] = useState(user?.profile?.profile_visibility || 'all');
  const [horoEnabled, setHoroEnabled] = useState(user?.religious_details?.horoscope_matching_enabled ?? true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      // Update visibility setting
      await profileApi.patchPersonal({ profile_visibility: visibility });
      // Update horoscope matching toggle
      await profileApi.patchReligion({ horoscope_matching_enabled: horoEnabled });
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveSettings} className="space-y-6 fade-in-up">
      {/* Header */}
      <div>
        <h2 className="font-serif text-xl font-bold text-[#800020] flex items-center gap-2">
          <Settings className="w-5 h-5" /> Account &amp; Privacy Settings
        </h2>
        <p className="text-xs text-[#1F1F1F]/50 mt-0.5">Control your profile discoverability, alerts frequency, and security options</p>
      </div>

      {saved && (
        <div className="p-4 rounded-xl flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">Settings updated successfully.</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Discoverability */}
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C5A059]" /> Profile Visibility
          </h3>
          <p className="text-xs text-[#1F1F1F]/60">Select who is authorized to view your matrimonial card profile.</p>
          <div className="space-y-2">
            {[
              { id: 'all', label: 'All Registered Members', desc: 'Anyone on the platform can discover you.' },
              { id: 'approved', label: 'Approved Members Only', desc: 'Only users approved by admin can view your profile.' },
              { id: 'private', label: 'Private / Incognito', desc: 'Conceal profile. Only visible to those you like.' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-start gap-3 p-3 rounded-xl border border-[#C5A059]/10 hover:bg-[#FAF8F6] cursor-pointer">
                <input
                  type="radio"
                  name="visibility"
                  value={opt.id}
                  checked={visibility === opt.id}
                  onChange={() => setVisibility(opt.id)}
                  className="mt-1"
                />
                <div>
                  <p className="text-xs font-bold text-[#1F1F1F]">{opt.label}</p>
                  <p className="text-[10px] text-[#1F1F1F]/50 mt-0.5">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 2. Notifications & Match Settings */}
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#C5A059]" /> System Alerts
          </h3>
          <p className="text-xs text-[#1F1F1F]/60">Manage email notifications and advanced matching metrics.</p>
          
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 rounded-xl border border-[#C5A059]/10 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-[#1F1F1F]">Email Notifications</p>
                <p className="text-[10px] text-[#1F1F1F]/50 mt-0.5">Receive digests of new matches and chat requests.</p>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={() => setEmailAlerts(!emailAlerts)}
                className="w-4 h-4 text-[#800020]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl border border-[#C5A059]/10 cursor-pointer">
              <div>
                <p className="text-xs font-bold text-[#1F1F1F]">Astrological Porondam Matching</p>
                <p className="text-[10px] text-[#1F1F1F]/50 mt-0.5">Evaluate compatibility score including moon signs.</p>
              </div>
              <input
                type="checkbox"
                checked={horoEnabled}
                onChange={() => setHoroEnabled(!horoEnabled)}
                className="w-4 h-4 text-[#800020]"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-[#C5A059]/10">
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Update Settings'}
        </button>
      </div>
    </form>
  );
}
