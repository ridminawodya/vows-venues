'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useState, useEffect, useCallback } from 'react';
import { matchApi } from '@/lib/api';
import type { PublicUser, UserProfile } from '@/lib/types';
import { Search, MapPin, Star, GraduationCap, Briefcase, User, Heart, Compass } from 'lucide-react';
import Link from 'next/link';

export default function SearchPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <SearchContent />
      </AppLayout>
    </AuthGuard>
  );
}

function SearchContent() {
  const [results, setResults] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    religion: '',
    caste: '',
    district: '',
    education: '',
    gender: '',
    age_min: '',
    age_max: '',
  });

  const handleSearch = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const data = await matchApi.search(params);
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    handleSearch();
  }, [handleSearch]);

  return (
    <div className="space-y-6 fade-in-up">
      {/* Search Header */}
      <div>
        <h2 className="font-serif text-xl font-bold text-[#800020] flex items-center gap-2">
          <Search className="w-5 h-5" /> Advanced Profile Finder
        </h2>
        <p className="text-xs text-[#1F1F1F]/50 mt-0.5">Filter the entire platform database by community, background, and location</p>
      </div>

      {/* Filters Card */}
      <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Gender</label>
            <select
              value={filters.gender}
              onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
              className="premium-select text-xs py-1.5"
            >
              <option value="">Any</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Religion</label>
            <select
              value={filters.religion}
              onChange={(e) => setFilters({ ...filters, religion: e.target.value })}
              className="premium-select text-xs py-1.5"
            >
              <option value="">Any</option>
              <option value="Buddhist">Buddhist</option>
              <option value="Hindu">Hindu</option>
              <option value="Christian">Christian</option>
              <option value="Islam">Islam</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">District</label>
            <input
              type="text"
              value={filters.district}
              onChange={(e) => setFilters({ ...filters, district: e.target.value })}
              placeholder="e.g. Colombo"
              className="premium-input text-xs py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Caste</label>
            <input
              type="text"
              value={filters.caste}
              onChange={(e) => setFilters({ ...filters, caste: e.target.value })}
              placeholder="e.g. Govigama"
              className="premium-input text-xs py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Education</label>
            <select
              value={filters.education}
              onChange={(e) => setFilters({ ...filters, education: e.target.value })}
              className="premium-select text-xs py-1.5"
            >
              <option value="">Any</option>
              <option value="Bachelor's">Bachelor&apos;s</option>
              <option value="Master's">Master&apos;s</option>
              <option value="PhD">PhD</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Min Age</label>
            <input
              type="number"
              value={filters.age_min}
              onChange={(e) => setFilters({ ...filters, age_min: e.target.value })}
              placeholder="e.g. 21"
              className="premium-input text-xs py-1.5"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[#1F1F1F]/40 block mb-1">Max Age</label>
            <input
              type="number"
              value={filters.age_max}
              onChange={(e) => setFilters({ ...filters, age_max: e.target.value })}
              placeholder="e.g. 35"
              className="premium-input text-xs py-1.5"
            />
          </div>
          <div className="flex items-end justify-end">
            <button onClick={handleSearch} className="btn-primary w-full py-2.5 rounded-xl text-xs">
              <Search className="w-3.5 h-3.5" /> Filter Search
            </button>
          </div>
        </div>
      </div>

      {/* Results grid */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-4 border-[#800020] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm font-semibold text-[#800020]/75">Querying seeker profiles...</p>
          </div>
        ) : results.length === 0 ? (
          <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-14 text-center">
            <Compass className="w-10 h-10 mx-auto text-[#800020]/20 mb-3" />
            <p className="text-sm font-semibold text-[#1F1F1F]/70">No profiles found matching your search</p>
            <p className="text-xs text-[#1F1F1F]/40 mt-1">Try expanding your location or age filters to show more seekers.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {results.map((u) => {
              const prof = (u.profile || {}) as UserProfile;
              const name = prof.first_name ? `${prof.first_name} ${prof.last_name || ''}`.trim() : 'Anonymous Seeker';
              const avatar = u.photos?.find(p => p.is_primary)?.image || '';

              return (
                <div key={u.id} className="p-5 rounded-2xl bg-white border border-[#C5A059]/20 hover:border-[#C5A059]/50 hover:shadow-md transition-all flex gap-4">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#FAF8F6] border border-[#C5A059]/30 shrink-0 relative">
                    {avatar ? (
                      <img src={avatar} alt={name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-lg font-bold text-[#800020]">
                        {name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div>
                      <span className="font-bold text-sm text-[#1F1F1F] hover:text-[#800020] cursor-pointer">
                        <Link href={`/profile/${u.id}`}>{name}</Link>
                      </span>
                      <p className="text-xs text-[#1F1F1F]/50">
                        {prof.age} yrs · {prof.gender} · {prof.district || 'Colombo'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[10px] text-[#1F1F1F]/60">
                      <span className="flex items-center gap-1"><Star className="w-3 h-3 text-[#C5A059]" /> {prof.religion}</span>
                      <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3 text-[#C5A059]" /> {prof.education?.split(" ")[0]}</span>
                      <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 text-[#C5A059]" /> {prof.profession}</span>
                    </div>
                  </div>
                  <div className="self-center">
                    <Link href={`/profile/${u.id}`} className="btn-gold px-3.5 py-1.5 text-xs rounded-xl">
                      View
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
