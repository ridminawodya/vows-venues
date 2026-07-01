'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth';



export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, fetchPersonas } = useAuthStore();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
  console.log("First useEffect started");

  const init = async () => {
    console.log("Before fetchPersonas");

    try {
      await fetchPersonas();
      console.log("After fetchPersonas");
    } catch (e) {
      console.error(e);
    }

    console.log("Setting checked true");
    setChecked(true);
  };

  init();
}, [fetchPersonas]);

  useEffect(() => {
    if (checked && !isLoading) {
      if (isAuthenticated()) {
        router.replace('/dashboard');
      } else {
        // TODO: Create /login page or handle unauthenticated state
        router.replace('/search');
      }
    }
  }, [checked, isLoading, isAuthenticated, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F6]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-[#800020] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#800020]/75">Loading Matrimonial Engine...</p>
      </div>
    </div>
  );
}