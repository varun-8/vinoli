'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Calendar,
  HeartHandshake,
  Home,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from './I18nProvider';

interface WorkspaceShellProps {
  profileName?: string;
  profileSub?: string;
  children: React.ReactNode;
}

export function WorkspaceShell({
  profileName = 'ஆதித்யா குருஜி',
  profileSub = 'கடக லக்னம் · Cancer asc',
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const { lang, setLang, dark, toggleDark, t } = useApp();

  const navItems = [
    { href: '/', icon: Home, ta: 'முகப்பு', en: 'Home' },
    { href: '/app/horoscope', icon: Sparkles, ta: 'ஜாதகம்', en: 'Horoscope' },
    { href: '/app/porutham', icon: HeartHandshake, ta: '10 பொருத்தம்', en: 'Marriage Porutham' },
    { href: '/panchangam', icon: Calendar, ta: 'பஞ்சாங்கம் & ஹோரை', en: 'Panchangam & Horai' },
    { href: '/jathagam', icon: Plus, ta: 'புதிய ஜாதகம்', en: 'New Chart' },
  ];

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 p-4 md:flex">
        <div>
          <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#141728] text-sm font-bold text-white">
              வி
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold">விண்ணொளி</span>
                <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono-tabular text-[9px] font-semibold text-[var(--text-muted)] border border-[var(--border-warm)]">
                  BETA
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)]">Vinnoli Jyotisha</p>
            </div>
          </Link>

          <p className="mb-2 px-2 font-mono-tabular text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            {t('பணிமனை', 'Workspace')}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] font-semibold'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t(item.ta, item.en)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-3 text-xs">
          <p className="font-semibold text-[var(--text-primary)]">
            {t('திருக்கணித இயந்திரம்', 'Thirukanitham Engine')}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Lahiri · VSOP87 · React Native API Ready
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-warm)] bg-[var(--bg-canvas)]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/jathagam"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-blue-soft)] text-sm font-bold text-[var(--accent-blue)] md:hidden"
            >
              வி
            </Link>
            <div>
              <p className="text-sm font-bold leading-tight">{profileName}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{profileSub}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
              className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
            >
              {lang === 'ta' ? 'EN' : 'தமிழ்'}
            </button>
            <button
              type="button"
              onClick={toggleDark}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/jathagam"
              className="rounded-lg bg-[var(--accent-blue)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              {t('புதிய ஜாதகம்', 'New Chart')}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
