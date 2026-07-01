'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { profileApi, matchApi, msgApi } from '@/lib/api';
import type { PublicUser, UserProfile, FamilyDetails, ReligiousDetails, LifestyleDetails } from '@/lib/types';
import { Heart, MessageCircle, MapPin, User, Star, GraduationCap, Briefcase, Compass, Users, CheckCircle } from 'lucide-react';

export default function PublicProfilePage() {
  return (
    <AuthGuard>
      <AppLayout>
        <PublicProfileContent />
      </AppLayout>
    </AuthGuard>
  );
}

function PublicProfileContent() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [profileData, setProfileData] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const fetchPublicData = async () => {
      try {
        setLoading(true);
        const data = await profileApi.getPublic(id);
        setProfileData(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPublicData();
    }
  }, [id]);

  const handleLike = async () => {
    if (!profileData) return;
    try {
      const res = await matchApi.like(profileData.id);
      setLiked((prev) => !prev);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartMessage = async () => {
    if (!profileData) return;
    try {
      const res = await msgApi.start(profileData.id);
      router.push(`/messages/${res.conversation_id}`);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Retrieving seeker profile...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="text-center py-16">
        <p className="text-sm font-semibold text-[#800020]">Profile not found</p>
      </div>
    );
  }

  const prof = (profileData.profile || {}) as UserProfile;
  const rel = (profileData.religious_details || {}) as ReligiousDetails;
  const lifestyle = (profileData.lifestyle_details || {}) as LifestyleDetails;
  const family = (profileData.family_details || {}) as FamilyDetails;
  const name = prof.first_name ? `${prof.first_name} ${prof.last_name || ''}`.trim() : 'Anonymous Seeker';
  const avatar = profileData.photos?.find(p => p.is_primary)?.image || '';

  return (
    <div className="space-y-6 fade-in-up">
      {/* Profile Header Card */}
      <div className="relative overflow-hidden rounded-3xl p-6 md:p-8 text-white shadow-xl"
        style={{ background: 'linear-gradient(135deg, var(--brand-burgundy), var(--brand-burgundy-deep))' }}>
        <div className="absolute inset-0 ornament opacity-[0.06] pointer-events-none" />
        <div className="relative flex flex-col md:flex-row items-center md:items-start gap-6">
          
          {/* Photo */}
          <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-white/20 bg-white/10 shrink-0 relative">
            {avatar ? (
              <img src={avatar} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-serif text-3xl font-bold text-white">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          {/* Core metadata */}
          <div className="flex-1 text-center md:text-left space-y-2.5">
            <span className="badge badge-gold bg-white/15 text-[#C5A059] font-bold py-0.5 px-3 rounded-full text-xs">
              Seeker Profile verified
            </span>
            <h2 className="text-2xl font-serif font-semibold">{name}</h2>
            <div className="flex flex-wrap gap-4 justify-center md:justify-start text-sm">
              <span className="flex items-center gap-1"><User className="w-4 h-4 text-[#C5A059]" /> {prof.age} yrs · {prof.gender}</span>
              <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-[#C5A059]" /> {prof.district || 'Colombo'}</span>
              <span className="flex items-center gap-1"><Star className="w-4 h-4 text-[#C5A059]" /> {prof.religion} ({prof.caste || 'Govigama'})</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 self-center shrink-0">
            <button
              onClick={handleLike}
              className={`btn-gold px-4 py-2 text-xs rounded-xl flex items-center gap-1.5 transition-all ${liked ? 'bg-[#C5A059] text-white' : ''}`}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-current text-white' : ''}`} />
              {liked ? 'Expressed Interest' : 'Express Interest'}
            </button>
            <button
              onClick={handleStartMessage}
              className="px-4 py-2 text-xs rounded-xl text-white flex items-center gap-1.5 bg-white/15 border border-white/20 hover:bg-white/25 transition-all"
            >
              <MessageCircle className="w-4 h-4" /> Message
            </button>
          </div>
        </div>
      </div>

      {/* Bio / Description */}
      {prof.bio && (
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm">
          <h3 className="font-serif text-base font-bold text-[#800020] mb-3">Self Description</h3>
          <p className="text-sm text-[#1F1F1F]/70 leading-relaxed italic">&ldquo;{prof.bio}&rdquo;</p>
        </div>
      )}

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* 1. Professional & Educational Details */}
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#C5A059]" /> Education & Profession
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Qualification</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{prof.education || 'Bachelor\'s'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Profession</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{prof.profession || 'Doctor'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Employer</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{prof.employer || 'Hospital'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Income Range</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{prof.income_range || '100k-200k LKR'}</p>
            </div>
          </div>
        </div>

        {/* 2. Family Background Details */}
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#C5A059]" /> Family Background
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Family Type</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{family.family_type || 'Nuclear'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Family Status</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{family.family_status || 'Upper Middle Class'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Family Values</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{family.family_values || 'Moderate'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Siblings count</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{family.siblings_count ?? '0'}</p>
            </div>
          </div>
        </div>

        {/* 3. Horoscope Coordinates */}
        {rel.nakshatra && (
          <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
              <Star className="w-5 h-5 text-[#C5A059]" /> Astrological Birth Signs
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Nakshatra (Star)</p>
                <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{rel.nakshatra}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Rasi (Moon Sign)</p>
                <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{rel.rasi}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Lagnam (Ascendant)</p>
                <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{rel.lagnam}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Kuja Dosham</p>
                <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{rel.kuja_dosha || 'No'}</p>
              </div>
            </div>
          </div>
        )}

        {/* 4. Lifestyle Details */}
        <div className="bg-white border border-[#C5A059]/20 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-serif text-base font-bold text-[#800020] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#C5A059]" /> Lifestyle & Preferences
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Diet Type</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{lifestyle.diet || 'Non-Vegetarian'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Smoking</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{lifestyle.smoking || 'Never'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Drinking</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{lifestyle.drinking || 'Socially'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-[#1F1F1F]/40 uppercase">Migration Intent</p>
              <p className="text-sm font-semibold text-[#1F1F1F] mt-0.5">{prof.migration_intent || 'Open to Migration'}</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
