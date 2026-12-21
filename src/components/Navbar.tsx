'use client';

import React from 'react';
import Link from 'next/link';
import { Moon, Sparkles, Sun } from 'lucide-react';
import { useApp } from './I18nProvider';

export function Navbar() {
  const { lang, setLang, dark, toggleDark, t } = useApp();

  return (
    <header className="sticky top-3 z-50 mx-auto w-full max-w-6xl px-4">
      <nav className="flex items-center justify-between rounded-full border border-[var(--border-warm)] bg-[var(--bg-surface)]/90 gap-2 px-2.5 py-2 shadow-sm sm:px-4 backdrop-blur-md">
        <Link href="/" aria-label={t('விண்ணொளி முகப்பு', 'Vinnoli home')} className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#141728] min-[350px]:hidden min-[380px]:flex text-sm font-bold text-white shadow-sm">
            வி
          </span>
          <span className="whitespace-nowrap text-sm font-bold tracking-tight sm:text-base text-[var(--text-primary)]">
            {t('விண்ணொளி', 'Vinnoli')}
          </span>
          <span className="hidden rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] lg:inline">
            BETA
          </span>
        </Link>

        <div className="hidden items-center gap-5 text-sm font-medium text-[var(--text-muted)] lg:flex">
          <Link href="/#features" className="hover:text-[var(--text-primary)] transition-colors">
            {t('சிறப்பம்சங்கள்', 'Features')}
          </Link>
          <Link href="/jathagam" className="hover:text-[var(--text-primary)] transition-colors">
            {t('இலவச ஜாதகம்', 'Free Jathagam')}
          </Link>
          <Link href="/panchangam" className="hover:text-[var(--text-primary)] transition-colors">
            {t('பஞ்சாங்கம்', 'Panchangam')}
          </Link>
          <Link href="/app/porutham" className="hover:text-[var(--text-primary)] transition-colors">
            {t('10 பொருத்தம்', 'Porutham')}
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLang('ta')}
              aria-pressed={lang === 'ta'}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                lang === 'ta'
                  ? 'bg-[#181715] text-white dark:bg-white dark:text-[#181715]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              தமிழ்
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                lang === 'en'
                  ? 'bg-[#181715] text-white dark:bg-white dark:text-[#181715]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={toggleDark}
            aria-label="Toggle dark mode"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-warm)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/app/horoscope"
            aria-label={t('செயலி திற', 'Open App')}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-blue)] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('செயலி திற', 'Open App')}</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
