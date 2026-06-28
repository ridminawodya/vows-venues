// ─── Vows & Venues — Zustand Auth Store ──────────────────────────────────────
'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from './types';

interface AuthState {
  user: User | null;
  access: string | null;
  refresh: string | null;
  isLoading: boolean;
  setAuth: (user: User, access: string, refresh: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      access: null,
      refresh: null,
      isLoading: false,

      setAuth: (user, access, refresh) => {
        // Store tokens in localStorage for Axios interceptor
        if (typeof window !== 'undefined') {
          localStorage.setItem('access_token', access);
          localStorage.setItem('refresh_token', refresh);
        }
        set({ user, access, refresh });
      },

      setUser: (user) => set({ user }),

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
        set({ user: null, access: null, refresh: null });
      },

      isAuthenticated: () => {
        const { access } = get();
        return !!access;
      },

      isAdmin: () => {
        const { user } = get();
        return !!user?.is_staff;
      },
    }),
    {
      name: 'vv-auth',
      partialize: (state) => ({
        user: state.user,
        access: state.access,
        refresh: state.refresh,
      }),
    }
  )
);
