import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { AppStateProvider } from './proposal_consent/AppStateContext';
import { GoogleOAuthProvider } from "@react-oauth/google";
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Vows & Venues | Sri Lankan Matrimonial Platform',
  description:
    'Find your perfect life partner. Vows & Venues uses intelligent matching to connect Sri Lankan singles with cultural compatibility and horoscope insights.',
  keywords: ['Sri Lankan matrimonial', 'marriage matching', 'Sri Lanka', 'horoscope compatibility'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#800020',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:font-semibold" style={{ color: 'var(--color-primary)' }}>
          Skip to main content
        </a>
        <div className="min-h-screen flex flex-col">
          <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
            <AppStateProvider>
              {children}
            </AppStateProvider>
          </GoogleOAuthProvider>
        </div>
      </body>
    </html>
  );
}