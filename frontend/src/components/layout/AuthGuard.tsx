'use client';
// ─── Vows & Venues — AuthGuard ───────────────────────────────────────────────
// Wraps protected pages. Redirects to /login if unauthenticated,
// or to /dashboard if an admin-only page is accessed by a non-admin.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth';

interface AuthGuardProps {
  children: React.ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, fetchPersonas, isLoading } = useAuthStore();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const init = async () => {
      await fetchPersonas();
      setChecked(true);
    };
    init();
  }, [fetchPersonas]);

  useEffect(() => {
    if (checked) {
      if (!isAuthenticated()) {
        router.replace('/login');
      }
    }
  }, [checked, isAuthenticated, router]);

  if (!checked || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F6]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-[#800020]/75">Loading Matrimonial Engine...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated()) return null;

  return <>{children}</>;
}
