'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/auth';
import { profileApi, matchApi, notifApi } from '@/lib/api';
import type { MatchScore, Notification as NotifType, UserProfile } from '@/lib/types';
import { Heart, User, ShieldAlert, Sparkles, Star, MapPin, Briefcase, Bell, CheckCircle2, ChevronRight, Bookmark } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <DashboardContent />
      </AppLayout>
    </AuthGuard>
  );
}

function DashboardContent() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    completion: 0,
    matchesCount: 0,
    unreadNotifs: 0,
    favoritesCount: 0,
    sections: {} as Record<string, number>,
  });
  const [suggestions, setSuggestions] = useState<MatchScore[]>([]);
  const [notifications, setNotifications] = useState<NotifType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // 1. Fetch profile completion
        const completionData = await profileApi.getCompletion();
        // 2. Fetch matches suggestions
        const matchesData = await matchApi.suggestions();
        // 3. Fetch notifications
        const notifData = await notifApi.list();
        // 4. Fetch shortlisted
        const shortlistedData = await matchApi.shortlisted();

        setStats({
          completion: completionData.overall,
          matchesCount: matchesData.length,
          unreadNotifs: notifData.unread_count,
          favoritesCount: shortlistedData.length,
          sections: completionData.sections,
        });
        setSuggestions(matchesData.slice(0, 3));
        setNotifications(notifData.notifications.slice(0, 3));
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const displayName = user?.profile?.first_name
    ? `${user.profile.first_name} ${user.profile.last_name || ''}`.trim()
    : user?.username || 'User';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading your dashboard insights...</p>
      </div>
    );
  }

  // Generate warning logs if profile is incomplete
  const missingWarnings = [];
  if (stats.sections.photos === 0) missingWarnings.push('No photos uploaded. Please upload a profile photo.');
  if (stats.sections.personal < 50) missingWarnings.push('Personal information is incomplete.');
  if (stats.sections.religion === 0) missingWarnings.push('Horoscope & Nakshatra coordinates are missing.');
  if (stats.sections.preferences === 0) missingWarnings.push('Partner criteria settings have not been configured.');

  return (
    <div className="space-y-8 fade-in-up">
      {/* ── Welcome Banner ── */}
      <div className="relative overflow-hidden rounded-3xl p-8 text-white shadow-xl"
        style={{ background: 'linear-gradient(135deg, var(--brand-burgundy-deep), var(--brand-burgundy))' }}>
        <div className="absolute inset-0 ornament opacity-[0.08] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/15 text-white/90">
              <Sparkles className="w-3.5 h-3.5 text-white" />
              Active Persona: {user?.is_staff ? 'System Administrator' : 'Matrimonial Seeker'}
            </span>
            <h1 className="text-3xl font-bold font-serif">Aayubowan, {displayName}!</h1>
            <p className="text-white/70 max-w-xl text-sm leading-relaxed">
              Welcome back to your matrimonial console. Here is your compatibility overview, match requests, and recent activity.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-black/15 p-4 rounded-2xl border border-white/10 shrink-0">
            <div className="relative w-12 h-12 rounded-full border-2 border-[#C5A059] flex items-center justify-center text-[#C5A059] font-serif text-lg font-black bg-[#FAF8F6]/10">
              {stats.completion}%
            </div>
            <div>
              <p className="text-xs font-sans text-white/50 font-bold uppercase tracking-wider">Profile Strength</p>
              <p className="text-sm font-semibold text-white mt-0.5">{stats.completion === 100 ? 'Fully Strong' : 'Requires Updates'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Missing Information Warnings ── */}
      {missingWarnings.length > 0 && (
        <div className="rounded-2xl p-5 flex items-start gap-4 border-l-4 border-[#C5A059] bg-[#C5A059]/5 shadow-sm">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-[#C5A059]/10">
            <ShieldAlert className="w-5 h-5 text-[#C5A059]" />
          </div>
          <div className="min-w-0">
            <p className="font-sans font-bold text-sm text-[#800020] mb-1.5">
              Suggestions Might Be Restricted
            </p>
            {missingWarnings.map((w, i) => (
              <p key={i} className="font-sans text-xs text-[#1F1F1F]/70 leading-relaxed">
                · {w}
              </p>
            ))}
            <Link href="/profile/edit" className="inline-flex items-center text-xs font-bold text-[#800020] hover:text-[#800020]/80 mt-3 gap-1">
              Complete Profile Sections <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* ── Quick Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Top Suggestions', count: stats.matchesCount, color: 'text-[#800020]', icon: <Heart className="w-5 h-5" />, href: '/matches' },
          { label: 'Unread Alerts', count: stats.unreadNotifs, color: 'text-amber-600', icon: <Bell className="w-5 h-5" />, href: '/notifications' },
          { label: 'Shortlisted Profiles', count: stats.favoritesCount, color: 'text-[#C5A059]', icon: <Bookmark className="w-5 h-5" />, href: '/favorites' },
          { label: 'Profile Completion', count: `${stats.completion}%`, color: 'text-[#1F1F1F]', icon: <User className="w-5 h-5" />, href: '/profile' },
        ].map((item, idx) => (
          <Link href={item.href} key={idx} className="block p-5 rounded-2xl bg-white border border-[#C5A059]/20 hover:border-[#C5A059]/50 hover:shadow-md transition-all">
            <div className="flex justify-between items-center mb-3">
              <span className={`p-2 rounded-xl bg-[#FAF8F6] ${item.color}`}>
                {item.icon}
              </span>
              <span className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase tracking-widest">Stats</span>
            </div>
            <p className="text-2xl font-black text-[#1F1F1F] font-serif">{item.count}</p>
            <p className="text-xs font-semibold text-[#1F1F1F]/50 mt-1">{item.label}</p>
          </Link>
        ))}
      </div>

      {/* ── Main Dashboard Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Top Match Suggestions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#800020]">Smart Suggestions</h2>
              <p className="text-xs text-[#1F1F1F]/50">Ranked by combined compatibility and horoscope checks</p>
            </div>
            <Link href="/matches" className="text-xs font-bold text-[#800020] hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {suggestions.length === 0 ? (
              <div className="rounded-2xl p-8 border border-[#C5A059]/20 text-center bg-white">
                <Heart className="w-10 h-10 mx-auto text-[#800020]/20 mb-3" />
                <p className="text-sm font-semibold text-[#1F1F1F]/60">No suggestions available</p>
                <p className="text-xs text-[#1F1F1F]/40 mt-1">Please expand your search preferences or complete your profile details.</p>
              </div>
            ) : (
              suggestions.map((item, idx) => {
                const other = item.candidate;
                const otherProfile = (other?.profile || {}) as UserProfile;
                const name = otherProfile?.first_name ? `${otherProfile.first_name} ${otherProfile.last_name || ''}`.trim() : 'Anonymous Seeker';
                const avatar = other?.photos?.find(p => p.is_primary)?.image || '';

                return (
                  <div key={item.id} className="p-5 rounded-2xl bg-white border border-[#C5A059]/20 flex items-center gap-4 hover:shadow-md transition-all">
                    <div className="relative w-16 h-16 shrink-0 rounded-2xl overflow-hidden border border-[#C5A059]/40 bg-[#FAF8F6]">
                      {avatar ? (
                        <img src={avatar} alt={name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-serif text-xl font-bold text-[#800020]">
                          {name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="absolute bottom-1 right-1 bg-emerald-600 w-3 h-3 rounded-full border-2 border-white" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1F1F1F] truncate">{name}</span>
                        <span className="badge badge-gold bg-[#C5A059]/10 text-[#C5A059] px-2 py-0.5 text-[9px] rounded-full font-bold">
                          #{idx + 1} Suggestion
                        </span>
                      </div>
                      <p className="text-xs text-[#1F1F1F]/50">
                        {otherProfile.age} yrs · {otherProfile.gender} · {otherProfile.district || 'Colombo'}
                      </p>
                      <div className="flex gap-4 pt-1">
                        <span className="text-[10px] text-[#1F1F1F]/60 flex items-center gap-1">
                          <Star className="w-3 h-3 text-[#C5A059]" /> {otherProfile.religion || 'Buddhist'}
                        </span>
                        <span className="text-[10px] text-[#1F1F1F]/60 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-[#C5A059]" /> {otherProfile.profession || 'Engineer'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col items-center">
                      <div className="text-xl font-black text-[#800020] font-serif">{Math.round(item.overall_score)}%</div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600">Match</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Recent Activity / Notifications */}
        <div className="space-y-4">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#800020]">Recent Activity</h2>
            <p className="text-xs text-[#1F1F1F]/50">Latest alerts, chat updates, and match approvals</p>
          </div>

          <div className="rounded-2xl border border-[#C5A059]/20 bg-white p-5 space-y-4">
            {notifications.length === 0 ? (
              <div className="text-center py-6">
                <Bell className="w-8 h-8 text-[#1F1F1F]/20 mx-auto mb-2" />
                <p className="text-xs text-[#1F1F1F]/50 font-semibold">No recent notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-[#C5A059]/10">
                {notifications.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex gap-3">
                    <span className="text-[#800020] shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1F1F1F]">{item.title}</p>
                      <p className="text-[11px] text-[#1F1F1F]/70 leading-relaxed mt-0.5">{item.body}</p>
                      <p className="text-[9px] text-[#1F1F1F]/40 mt-1 font-semibold">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link href="/notifications" className="block text-center text-xs font-bold text-[#800020] hover:underline pt-2 border-t border-[#C5A059]/10">
              Go to Notification Log
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
