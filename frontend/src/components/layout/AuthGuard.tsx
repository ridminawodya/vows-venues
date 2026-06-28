'use client';
// ─── Vows & Venues — AuthGuard ───────────────────────────────────────────────
// Wraps protected pages. Redirects to /login if unauthenticated,
// or to /dashboard if an admin-only page is accessed by a non-admin.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth';

interface AuthGuardProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

export default function AuthGuard({ children, adminOnly = false }: AuthGuardProps) {
  const { isAuthenticated, isAdmin } = useAuthStore();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login');
      return;
    }
    if (adminOnly && !isAdmin()) {
      router.replace('/dashboard');
      return;
    }
    setChecked(true);
  }, [isAuthenticated, isAdmin, adminOnly, router]);

  // Avoid flashing protected content before redirect resolves
  if (!checked) return null;
  if (!isAuthenticated()) return null;
  if (adminOnly && !isAdmin()) return null;

  return <>{children}</>;
}
