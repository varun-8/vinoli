import type { Metadata } from 'next';
import './globals.css';
import { I18nProvider } from '@/components/I18nProvider';

export const metadata: Metadata = {
  title: 'விண்ணொளி (Vinnoli) — திருக்கணித வேத ஜோதிட மென்பொருள்',
  description:
    'Vinnoli (விண்ணொளி) — Thirukanitham & Lahiri Ayanamsa Vedic Astrology Workspace: Rasi, Navamsa, Shodasavarga, Vimshottari Dasha, 10-Porutham & Daily Tamil Panchangam.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ta" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
