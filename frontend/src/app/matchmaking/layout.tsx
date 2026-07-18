import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Vows & Venues | Matchmaking',
  description:
    'Find your perfect life partner. Vows & Venues uses intelligent matching to connect Sri Lankan singles with cultural compatibility and horoscope insights.',
};

export default function MatchmakingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="vv-matchmaking-pink-theme min-h-screen flex flex-col">
      {children}
    </div>
  );
}