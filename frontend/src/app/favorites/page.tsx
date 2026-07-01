'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useState, useEffect } from 'react';
import { matchApi } from '@/lib/api';
import type { PublicUser, UserProfile } from '@/lib/types';
import { Bookmark, Star, GraduationCap, Briefcase, User, MapPin } from 'lucide-react';
import Link from 'next/link';

export default function FavoritesPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <FavoritesContent />
      </AppLayout>
    </AuthGuard>
  );
}

function FavoritesContent() {
  const [favorites, setFavorites] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const data = await matchApi.shortlisted();
      setFavorites(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleRemoveFavorite = async (id: string) => {
    try {
      await matchApi.removeShortlist(id);
      setFavorites((prev) => prev.filter((fav) => fav.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading your bookmarked profiles...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in-up">
      {/* Header */}
      <div>
        <h2 className="font-serif text-xl font-bold text-[#800020] flex items-center gap-2">
          <Bookmark className="w-5 h-5 fill-current text-[#800020]" /> Bookmarked Profiles
        </h2>
        <p className="text-xs text-[#1F1F1F]/50 mt-0.5">Profiles you have shortlisted for further family evaluation</p>
      </div>

      {/* Favorites list */}
      <div className="space-y-4">
        {favorites.length === 0 ? (
          <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-16 text-center space-y-4">
            <Bookmark className="w-12 h-12 mx-auto text-[#800020]/25" />
            <h3 className="font-serif font-bold text-lg text-[#800020]">No favorited profiles</h3>
            <p className="text-xs text-[#1F1F1F]/50 max-w-xs mx-auto leading-relaxed">
              Shortlist profiles from match recommendations to review and contrast their details later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {favorites.map((fav) => {
              const prof = (fav.profile || {}) as UserProfile;
              const name = prof.first_name ? `${prof.first_name} ${prof.last_name || ''}`.trim() : 'Anonymous Seeker';
              const avatar = fav.photos?.find(p => p.is_primary)?.image || '';

              return (
                <div key={fav.id} className="p-5 rounded-2xl bg-white border border-[#C5A059]/20 hover:shadow-md transition-all flex gap-4">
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
                        <Link href={`/profile/${fav.id}`}>{name}</Link>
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

                  <div className="self-center flex flex-col gap-2 shrink-0">
                    <Link href={`/profile/${fav.id}`} className="btn-gold px-3 py-1 text-[10px] rounded-xl text-center">
                      View Profile
                    </Link>
                    <button
                      onClick={() => handleRemoveFavorite(fav.id)}
                      className="px-3 py-1 text-[10px] rounded-xl text-rose-600 border border-rose-200 hover:bg-rose-50 transition-colors"
                    >
                      Remove
                    </button>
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
