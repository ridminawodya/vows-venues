// ─── Vows & Venues — Zustand Auth Store ──────────────────────────────────────
'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from './types';
import { authApi } from './api';

interface AuthState {
  user: User | null;
  access: string | null;
  refresh: string | null;
  isLoading: boolean;
  personas: any[];
  activePersonaId: string | null;
  setAuth: (user: User, access: string, refresh: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
  isAdmin: () => boolean;
  fetchPersonas: () => Promise<void>;
  switchPersona: (id: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      access: null,
      refresh: null,
      isLoading: false,
      personas: [],
      activePersonaId: null,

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
        set({ user: null, access: null, refresh: null, activePersonaId: null });
      },

      isAuthenticated: () => {
        const { access } = get();
        return !!access;
      },

      isAdmin: () => {
        const { user } = get();
        return !!user?.is_staff;
      },

      fetchPersonas: async () => {
        set({ isLoading: true });
        try {
          const list = await authApi.personas();
          set({ personas: list, isLoading: false });
          // If not authenticated, default-authenticate to the first seeker persona
          if (!get().access && list.length > 0) {
            const defaultPersona = list[0];
            get().setAuth(defaultPersona.user, defaultPersona.access, defaultPersona.refresh);
            set({ activePersonaId: defaultPersona.id });
          } else if (get().access && list.length > 0) {
            // Re-sync activePersonaId based on active user id
            const activeUser = get().user;
            const matchingPersona = list.find((p) => p.id === activeUser?.id);
            if (matchingPersona) {
              set({ activePersonaId: matchingPersona.id });
            }
          }
        } catch (err) {
          console.error('Failed to fetch personas:', err);
          set({ isLoading: false });
        }
      },

      switchPersona: (id: string) => {
        const { personas } = get();
        const persona = personas.find((p) => p.id === id);
        if (persona) {
          get().setAuth(persona.user, persona.access, persona.refresh);
          set({ activePersonaId: id });
          // Force a full reload to reset all query cache/states across pages
          window.location.reload();
        }
      },
    }),
    {
      name: 'vv-auth',
      partialize: (state) => ({
        user: state.user,
        access: state.access,
        refresh: state.refresh,
        personas: state.personas,
        activePersonaId: state.activePersonaId,
      }),
    }
  )
);
