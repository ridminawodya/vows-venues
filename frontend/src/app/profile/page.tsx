'use client';

import AuthGuard from '@/components/layout/AuthGuard';
import AppLayout from '@/components/layout/AppLayout';
import ProfileScreen from '@/components/screens/ProfileScreen';
import { useAuthStore } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { profileApi } from '@/lib/api';

export default function ProfilePage() {
  return (
    <AuthGuard>
      <AppLayout>
        <ProfileContent />
      </AppLayout>
    </AuthGuard>
  );
}

function ProfileContent() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [completion, setCompletion] = useState(0);

  useEffect(() => {
    const fetchCompletion = async () => {
      try {
        const data = await profileApi.getCompletion();
        setCompletion(data.overall);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCompletion();
  }, [user]);

  if (!user) return null;

  // Map the backend User object fields to match SeekerProfile expected by the screen
  const mappedProfile = {
    id: user.id,
    seeker_code: user.username.toUpperCase(),
    gender: user.profile?.gender || 'Not specified',
    date_of_birth: user.profile?.date_of_birth || '',
    age: user.profile?.age || 0,
    height: user.profile?.height || 0,
    education: user.profile?.education || 'Not specified',
    profession: user.profile?.profession || 'Not specified',
    location: user.profile?.district || 'Not specified',
    religion: user.profile?.religion || 'Not specified',
    caste: user.profile?.caste || 'Not specified',
    bio: user.profile?.bio || '',
    is_active: !user.is_banned,
    hard_constraints: user.partner_preferences,
    soft_constraints: user.partner_preferences,
    horoscope_details: user.religious_details,
  };

  return (
    <ProfileScreen
      profile={mappedProfile}
      completionPct={completion}
      onEdit={() => router.push('/profile/edit')}
    />
  );
}
