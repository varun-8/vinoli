'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/I18nProvider';
import { VedicChart } from '@/components/VedicChart';
import { FullChartResult } from '@/lib/vedic/chart';
import { PanchangamResult } from '@/lib/vedic/panchangam';

export default function HomePage() {
  const { lang, t } = useApp();
  const [sample, setSample] = useState<FullChartResult | null>(null);
  const [panchangam, setPanchangam] = useState<PanchangamResult | null>(null);
  const [activeTab, setActiveTab] = useState<'charts' | 'dasha' | 'strength' | 'matching'>('charts');
  const [chartStyle, setChartStyle] = useState<'south' | 'north'>('south');

  useEffect(() => {
    fetch('/api/v1/chart')
      .then((r) => r.json())
      .then((d) => setSample(d))
      .catch(() => {});

    fetch('/api/v1/panchangam')
      .then((r) => r.json())
      .then((d) => setPanchangam(d))
      .catch(() => {});
  }, []);

  const d1 = sample?.shodasavarga.find((v) => v.meta.code === 'D1');
  const currentHorai = panchangam?.horai.find((h) => h.isCurrent) || panchangam?.horai[0];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-6xl px-4 pt-12 pb-16 sm:pt-20">
        {/* Decorative floating orbs */}
        <div className="pointer-events-none absolute left-4 top-28 hidden h-20 w-20 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 opacity-85 shadow-xl blur-[0.5px] lg:block" />
        <div className="pointer-events-none absolute right-8 top-32 hidden h-16 w-16 rounded-full bg-gradient-to-br from-blue-400 via-blue-600 to-indigo-800 opacity-85 shadow-xl lg:block" />
        <div className="pointer-events-none absolute left-16 top-64 hidden h-8 w-8 rounded-full bg-gradient-to-br from-rose-300 to-rose-500 opacity-80 shadow-md lg:block" />

        <div className="mx-auto max-w-3xl text-center">
          <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-muted)]">
            {t('திருக்கணித வேத ஜோதிட பணிமனை', 'THE VEDIC ASTROLOGY WORKSPACE · THIRUKANITHAM')}
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-6xl sm:leading-[1.08]">
            {t('துல்லியமான ஜாதகம்.', 'Powerful charts.')}
            <br />
            {t('எளிய கணிப்பு.', 'Simplified practice.')}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-[var(--text-muted)] sm:text-lg">
            {t(
              'திருக்கணிதம் & லஹிரி அயனாம்சம் அடிப்படையில் துல்லியமான ராசி, நவாம்சம், ஷோடசவர்க்கம், 120-வருட விம்சோத்தரி தசை மற்றும் 10 பொருத்தம் — தமிழ் மற்றும் ஆங்கிலத்தில்.',
              'High-precision Lahiri & Thirukanitham sidereal charts, 16 divisional vargas, 120-year Vimshottari dasha, and 10-porutham matching — Tamil-first & React Native ready.'
            )}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/jathagam"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-blue)] px-5 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity"
            >
              <Sparkles className="h-4 w-4" />
              <span>{t('இலவச ஜாதகம் பார்க்க', 'See your jathagam free')}</span>
            </Link>
            <Link
              href="/app/horoscope"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <span>{t('மாதிரி ஜாதகம் திற', 'Open sample workspace')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 font-medium">
              Web
            </span>
            <span className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 font-medium">
              React Native / Expo Ready
            </span>
            <span className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-subtle)] px-2.5 py-1 font-medium">
              REST API (/api/v1/*)
            </span>
          </div>
        </div>

        {/* HERO WORKSPACE PREVIEW CARD */}
        <div className="mt-12 rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-blue-soft)] text-lg font-bold text-[var(--accent-blue)]">
                {sample?.ascendant.symbol || '♋'}
              </div>
              <div>
                <p className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  {t('மாதிரி ஜாதகம் · திருக்கணிதம்', 'SAMPLE BIRTH CHART · LAHIRI')}
                </p>
                <h2 className="text-base font-bold">
                  {sample ? sample.input.name : 'ஆதித்யா குருஜி (Aditya Guruji)'}
                </h2>
              </div>
            </div>
            <Link
              href="/app/horoscope"
              className="rounded-lg bg-[var(--accent-blue-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-blue)] hover:opacity-90"
            >
              {t('முழு ஜாதகம் →', 'Full Workspace →')}
            </Link>
          </div>

          {sample && d1 ? (
            <div className="grid gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <VedicChart
                  title={t('ராசி கட்டம் (D1)', 'RASI (D1)')}
                  subtitle={t('தென்னிந்திய முறை', 'SOUTH · LAHIRI')}
                  centerTitle={lang === 'ta' ? 'ஆதித்யா குருஜி' : 'Aditya Guruji'}
                  centerSub={`${lang === 'ta' ? sample.moonSign.ta : sample.moonSign.en} · ${
                    lang === 'ta' ? sample.nakshatra.ta : sample.nakshatra.en
                  }`}
                  centerMeta="14 Aug 1991 · 4:50 AM"
                  lagnaSign={d1.lagnaSign}
                  positions={d1.positions}
                  placements={sample.placements}
                  styleMode="south"
                />
              </div>
              <div className="flex flex-col justify-between gap-4 md:col-span-7">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                      {t('லக்னம்', 'Lagna')}
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      {lang === 'ta' ? sample.ascendant.ta : sample.ascendant.en}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                      {t('ராசி', 'Moon Sign')}
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      {lang === 'ta' ? sample.moonSign.ta : sample.moonSign.en}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                      {t('நட்சத்திரம்', 'Nakshatra')}
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      {lang === 'ta' ? sample.nakshatra.ta : sample.nakshatra.en} ({sample.nakshatra.pada})
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                      {t('நடப்பு தசை', 'Current Dasha')}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[var(--accent-blue)]">
                      {lang === 'ta'
                        ? `${sample.dasha.currentMahadasha.lordTa} · ${sample.dasha.currentBhukti.lordTa}`
                        : `${sample.dasha.currentMahadasha.lordEn} · ${sample.dasha.currentBhukti.lordEn}`}
                    </p>
                  </div>
                </div>

                {/* Live Planetary Summary */}
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-4">
                  <p className="mb-2 font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                    {t('கிரக பலம் (Subhatvam − Papatvam)', 'PLANETARY STRENGTH SNAPSHOT')}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {sample.placements
                      .filter((p) => p.id !== 'La')
                      .slice(0, 6)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg bg-[var(--bg-surface)] px-3 py-2 text-xs border border-[var(--border-warm)]/60"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold" style={{ color: p.color }}>
                              {lang === 'ta' ? p.ta : p.en}
                            </span>
                            <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                              {p.degFormatted}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              p.score >= 30
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : p.score >= 10
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {lang === 'ta' ? p.dignityTa : p.dignity} ({p.score})
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              {t('ஜாதகம் கணிக்கப்படுகிறது...', 'Computing live ephemeris chart...')}
            </div>
          )}
        </div>
      </section>

      {/* METRICS BAR */}
      <section className="border-y border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 py-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 text-center sm:grid-cols-4">
          <div>
            <p className="text-2xl font-bold sm:text-3xl">VSOP87</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {t('துல்லிய வானியல் கணிப்பு', 'High-precision ephemeris')}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold sm:text-3xl">16</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {t('ஷோடசவர்க்க கட்டங்கள்', 'Shodasavarga divisional charts')}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold sm:text-3xl">120 {t('வருடம்', 'yrs')}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {t('விம்சோத்தரி தசா புத்தி', 'Vimshottari Dasha & Bhukti')}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold sm:text-3xl">10</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {t('திருமண தசப் பொருத்தம்', 'Classical Tamil Porutham rules')}
            </p>
          </div>
        </div>
      </section>

      {/* PRODUCT SHOWCASE (4 TABS) */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center">
          <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            {t('முழுமையான ஜோதிட பணிமனை', 'THE WHOLE READING, IN ONE PLACE')}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {t('அனைத்து கணிப்புகளும் ஒரே இடத்தில்.', 'Every calculation, verifiable & live.')}
          </h2>
        </div>

        <div className="mt-8 flex justify-center gap-2 border-b border-[var(--border-warm)]">
          {(
            [
              { id: 'charts', ta: 'கட்டங்கள்', en: 'Charts' },
              { id: 'dasha', ta: 'தசா காலம்', en: 'Dasha timing' },
              { id: 'strength', ta: 'கிரக பலம்', en: 'Planetary strength' },
              { id: 'matching', ta: '10 பொருத்தம்', en: 'Matching' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'border-[var(--accent-blue)] text-[var(--accent-blue)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t(tab.ta, tab.en)}
            </button>
          ))}
        </div>

        <div className="mt-8 grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            {activeTab === 'charts' && (
              <>
                <h3 className="text-2xl font-bold">
                  {t('தென்னிந்திய & வடஇந்திய கட்டங்கள்', 'South & North Indian Charts')}
                </h3>
                <p className="text-sm text-[var(--text-muted)]">
                  {t(
                    'ராசி, நவாம்சம் உட்பட 16 வர்க்க கட்டங்கள். கிரகங்களை தட்டினால் அவற்றின் பார்வை (Drishti) வீடுகள் ஒளிரும்.',
                    'All 16 Shodasavarga divisional charts. Tap any planet inside a cell to highlight its exact Parashari drishti aspects.'
                  )}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChartStyle('south')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      chartStyle === 'south'
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]'
                        : 'border-[var(--border-warm)]'
                    }`}
                  >
                    {t('தென்னிந்திய முறை', 'South Indian')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartStyle('north')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      chartStyle === 'north'
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]'
                        : 'border-[var(--border-warm)]'
                    }`}
                  >
                    {t('வடஇந்திய முறை', 'North Indian')}
                  </button>
                </div>
              </>
            )}
            {activeTab === 'dasha' && (
              <>
                <h3 className="text-2xl font-bold">
                  {t('120 வருட விம்சோத்தரி தசை', '120-Year Vimshottari Dasha')}
                </h3>
                <p className="text-sm text-[var(--text-muted)]">
                  {t(
                    'பிறந்த நட்சத்திரத்தின் கர்ப்பச் செல்லுபடி முதல் மகா தசை, புத்தி, அந்தரம் வரை துல்லிய தேதிகளுடன்.',
                    'Exact birth nakshatra balance down to Mahadasha, Bhukti, and Antaram dates.'
                  )}
                </p>
                <Link
                  href="/app/horoscope?tab=dasha"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent-blue)]"
                >
                  {t('தசா கால அட்டவணை பார்க்க →', 'Explore Dasha timeline →')}
                </Link>
              </>
            )}
            {activeTab === 'strength' && (
              <>
                <h3 className="text-2xl font-bold">
                  {t('சுபத்துவம் & கிரக பலம்', 'Subhatvam & Planetary Strength')}
                </h3>
                <p className="text-sm text-[var(--text-muted)]">
                  {t(
                    'உச்சம், ஆட்சி, நட்பு, பகை, நீசம், அஸ்தங்கதம் மற்றும் வக்ர நிலைகளைக் கொண்டு துல்லிய மதிப்பெண்.',
                    'Decomposes every planet into Subhatvam, Papatvam, and Sukshuma with dignity, combustion, and retrograde checks.'
                  )}
                </p>
              </>
            )}
            {activeTab === 'matching' && (
              <>
                <h3 className="text-2xl font-bold">
                  {t('திருமண 10 பொருத்தம்', '10-Porutham Marriage Matching')}
                </h3>
                <p className="text-sm text-[var(--text-muted)]">
                  {t(
                    'தினம், கணம், மகேந்திரம், ஸ்திரீ தீர்க்கம், யோனி, ராசி, ராசியாதிபதி, வசியம், ரஜ்ஜு, வேதை — முழுமையான ஆய்வு.',
                    'Evaluates all 10 classical Tamil Poruthams including critical Rajju & Vedhai checks.'
                  )}
                </p>
                <Link
                  href="/app/porutham"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent-blue)]"
                >
                  {t('பொருத்தம் பார்க்க →', 'Check Marriage Porutham →')}
                </Link>
              </>
            )}
          </div>

          <div className="md:col-span-7">
            {activeTab === 'charts' && sample && d1 && (
              <VedicChart
                title={t('ராசி (D1) — கிரகத்தைத் தட்டிப் பார்வை பார்க்க', 'RASI (D1) — TAP A PLANET FOR DRISHTI')}
                centerTitle={lang === 'ta' ? sample.moonSign.ta : sample.moonSign.en}
                centerSub={lang === 'ta' ? sample.nakshatra.ta : sample.nakshatra.en}
                lagnaSign={d1.lagnaSign}
                positions={d1.positions}
                placements={sample.placements}
                styleMode={chartStyle}
              />
            )}
            {activeTab !== 'charts' && (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6 shadow-sm">
                <div className="space-y-3">
                  {sample?.dasha.mahadashas.slice(0, 5).map((m) => (
                    <div
                      key={m.lord + m.startIso}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 px-4 py-3 text-sm"
                    >
                      <span className="font-bold">
                        {lang === 'ta' ? `${m.lordTa} மகா தசை` : `${m.lordEn} Mahadasha`}
                      </span>
                      <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                        {m.startIso.slice(0, 4)} – {m.endIso.slice(0, 4)} ({m.durationYears}y)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* LIVE PANCHANGAM & BILINGUAL BENTO */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-blue-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-blue)]">
                <Sun className="h-3.5 w-3.5" />
                {t('இன்றைய பஞ்சாங்கம் & ஹோரை', 'LIVE PANCHANGAM & HORAI')}
              </span>
              <Link href="/panchangam" className="text-xs font-semibold text-[var(--accent-blue)]">
                {t('முழு விபரம் →', 'Full almanac →')}
              </Link>
            </div>
            {panchangam ? (
              <div className="mt-5 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                    <p className="text-[var(--text-muted)]">{t('திதி', 'Tithi')}</p>
                    <p className="mt-1 text-sm font-bold">
                      {lang === 'ta' ? panchangam.tithi.ta : panchangam.tithi.en}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                    <p className="text-[var(--text-muted)]">{t('நட்சத்திரம்', 'Nakshatra')}</p>
                    <p className="mt-1 text-sm font-bold">
                      {lang === 'ta' ? panchangam.nakshatra.ta : panchangam.nakshatra.en}
                    </p>
                  </div>
                  <div className="rounded-xl bg-rose-500/10 p-3 text-rose-700 dark:text-rose-300">
                    <p className="opacity-80">{t('ராகு காலம்', 'Rahu Kalam')}</p>
                    <p className="mt-1 font-mono-tabular text-sm font-bold">
                      {panchangam.rahuKalam.start} – {panchangam.rahuKalam.end}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-700 dark:text-emerald-300">
                    <p className="opacity-80">{t('தற்போதைய ஹோரை', 'Active Horai')}</p>
                    <p className="mt-1 text-sm font-bold">
                      {currentHorai
                        ? lang === 'ta'
                          ? `${currentHorai.lordTa} ஹோரை`
                          : `${currentHorai.lordEn} Horai`
                        : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-6 text-sm text-[var(--text-muted)]">Loading live panchangam...</p>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6 shadow-sm flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
                <Smartphone className="h-3.5 w-3.5" />
                {t('React Native & மொபைல் தயார்', 'REACT NATIVE & MOBILE READY')}
              </span>
              <h3 className="mt-4 text-2xl font-bold">
                {t('தமிழ் முதல் — மொபைல் செயலிக்கும் தயார்', 'Built for Tamil & Mobile First')}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {t(
                  'அனைத்து கணிப்புகளும் சுத்தமான REST API மற்றும் TypeScript இயந்திரமாக வடிவமைக்கப்பட்டுள்ளன. React Native / Expo செயலியில் நேரடியாகப் பயன்படுத்தலாம்.',
                  'Every Vedic calculation runs through a portable TypeScript engine and clean /api/v1/* endpoints, ready for Expo / React Native.'
                )}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Open-Meteo Free Geocoding
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Zero Paid Keys Needed
              </span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-4 w-4 text-emerald-600" /> D1–D60 Shodasavarga
              </span>
              <span className="inline-flex items-center gap-1">
                <Compass className="h-4 w-4 text-emerald-600" /> Live Gochara
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[var(--text-primary)]">விண்ணொளி (Vinnoli)</span>
            <span>· {t('திருக்கணித வேத ஜோதிட பணிமனை', 'Thirukanitham Vedic Astrology')}</span>
          </div>
          <div className="flex gap-5">
            <Link href="/jathagam" className="hover:text-[var(--text-primary)]">
              {t('இலவச ஜாதகம்', 'Free Jathagam')}
            </Link>
            <Link href="/panchangam" className="hover:text-[var(--text-primary)]">
              {t('பஞ்சாங்கம்', 'Panchangam')}
            </Link>
            <Link href="/app/horoscope" className="hover:text-[var(--text-primary)]">
              {t('பணிமனை', 'Workspace')}
            </Link>
            <Link href="/app/porutham" className="hover:text-[var(--text-primary)]">
              {t('10 பொருத்தம்', 'Porutham')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
