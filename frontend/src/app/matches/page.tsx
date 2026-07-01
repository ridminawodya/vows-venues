'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import MatchResultsScreen from '@/components/screens/MatchResultsScreen';
import { useAuthStore } from '@/lib/auth';
import { matchApi, profileApi } from '@/lib/api';
import { useState, useEffect } from 'react';
import type { UserProfile } from '@/lib/types';

export default function MatchesPage() {
  return (
    <AuthGuard>
      <AppLayout>
        <MatchesContent />
      </AppLayout>
    </AuthGuard>
  );
}

function MatchesContent() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      // Fetch completeness warnings
      const comp = await profileApi.getCompletion();
      const wrns: string[] = [];
      if (comp.sections.photos === 0) wrns.push('You have not uploaded any photos. Seekers prefer profiles with photos.');
      if (comp.sections.preferences === 0) wrns.push('You have not set your partner preferences. Default parameters are being applied.');
      if (comp.sections.religion === 0) wrns.push('Horoscope details (Nakshatra, Rasi) are missing. Vedic Porondam calculations are disabled.');
      setWarnings(wrns);

      // Fetch suggestion scores
      const data = await matchApi.suggestions();
      
      // Map to Seeker Match format expected by MatchResultsScreen
      const mapped = data.map((item: any) => {
        const cand = item.candidate || {};
        const prof = (cand.profile || {}) as UserProfile;
        const rel = cand.religious_details || {};
        // TODO: Add sent_interactions to User type when backend serializes it
        const isLiked = false; // user?.sent_interactions?.some(
          // (i: any) => i.receiver === cand.id && i.interaction_type === 'like'
        // );

        return {
          id: cand.id,
          seeker_code: cand.username ? cand.username.toUpperCase() : 'SEEKER',
          gender: prof.gender || 'Not specified',
          age: prof.age || 25,
          height: prof.height || 160,
          education: prof.education || 'Not specified',
          profession: prof.profession || 'Not specified',
          location: prof.district || 'Not specified',
          religion: prof.religion || 'Not specified',
          caste: prof.caste || 'Not specified',
          bio: prof.bio || '',
          score: item.overall_score || 50,
          soft_score: item.overall_score,
          match_id: cand.id, // we pass candidate ID as match_id so we can update interactions easily
          status: isLiked ? 'Accepted' : 'Pending',
          porondam: rel.horoscope_matching_enabled && rel.nakshatra ? {
            total_score: item.sub_scores?.horoscope || 50,
            points_earned: Math.round((item.sub_scores?.horoscope || 50) * 0.1),
            points_max: 10,
            warnings: item.suggestions?.filter((s: string) => s.toLowerCase().includes('horoscope') || s.toLowerCase().includes('dosha')) || []
          } : null,
          proposal_status: 'approved',
          hard_validation: {
            passes: true,
            violations: []
          }
        };
      });

      setMatches(mapped);
    } catch (err) {
      console.error('Failed to load matches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchMatches();
    }
  }, [user]);

  const handleUpdateStatus = async (matchId: string, status: 'Accepted' | 'Rejected') => {
    try {
      if (status === 'Accepted') {
        // Toggle like (express interest)
        await matchApi.like(matchId);
      } else {
        // Toggle decline: locally remove or hide for simulation
        setMatches((prev) => prev.filter((m) => m.match_id !== matchId));
      }
      // Re-fetch matches to sync interaction badges and notification alerts
      fetchMatches();
    } catch (err) {
      console.error('Failed to update match status:', err);
    }
  };

  return (
    <MatchResultsScreen
      matches={matches}
      warnings={warnings}
      loading={loading}
      onUpdateStatus={handleUpdateStatus}
    />
  );
}
