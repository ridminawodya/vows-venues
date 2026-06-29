"use client";
/**
 * CoupleContext
 * -------------
 * Fetches and caches the active couple's profile and their most recent
 * system proposal. Child pages read from context — no extra fetches needed.
 *
 * In production replace COUPLE_ID with the value from the auth session.
 */

import React, {
  createContext, useContext, useState,
  useEffect, useCallback, ReactNode,
} from "react";
import { accountsApi, proposalsApi, ApiError } from "@/lib/api";
import type { CoupleProfile, Proposal } from "@/lib/types";

// ── Hardcoded for now — replace with auth session lookup ──────────────────
const COUPLE_ID = "WL-2024-0047";

interface CoupleContextValue {
  coupleId: string;
  profile: CoupleProfile | null;
  proposal: Proposal | null;           // latest system proposal
  allProposals: Proposal[];
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
  refreshProposals: () => Promise<void>;
  setProposal: (p: Proposal) => void;  // optimistic update from child pages
}

const CoupleContext = createContext<CoupleContextValue | null>(null);

export function CoupleProvider({ children }: { children: ReactNode }) {
  const [profile,      setProfile]      = useState<CoupleProfile | null>(null);
  const [proposal,     setProposal]     = useState<Proposal | null>(null);
  const [allProposals, setAllProposals] = useState<Proposal[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const p = await accountsApi.getProfile(COUPLE_ID);
      setProfile(p);
    } catch (e) {
      if (e instanceof ApiError) setError(`Profile: ${e.message}`);
    }
  }, []);

  const refreshProposals = useCallback(async () => {
    try {
      const res = await proposalsApi.list(COUPLE_ID);
      const list = res.results;
      setAllProposals(list);
      // Pick the most recent system proposal
      const sys = list.find(p => p.source === "system") ?? list[0] ?? null;
      setProposal(sys);
    } catch (e) {
      if (e instanceof ApiError) setError(`Proposals: ${e.message}`);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([refreshProfile(), refreshProposals()]);
      setLoading(false);
    })();
  }, [refreshProfile, refreshProposals]);

  return (
    <CoupleContext.Provider value={{
      coupleId: COUPLE_ID,
      profile,
      proposal,
      allProposals,
      loading,
      error,
      refreshProfile,
      refreshProposals,
      setProposal,
    }}>
      {children}
    </CoupleContext.Provider>
  );
}

export function useCouple(): CoupleContextValue {
  const ctx = useContext(CoupleContext);
  if (!ctx) throw new Error("useCouple must be used inside <CoupleProvider>");
  return ctx;
}
