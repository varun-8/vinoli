'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/I18nProvider';
import { LocationAutocomplete, LocationOption } from '@/components/LocationAutocomplete';
import { VedicChart } from '@/components/VedicChart';
import { FullChartResult } from '@/lib/vedic/chart';
import { AyanamsaType } from '@/lib/vedic/constants';

export default function JathagamPage() {
  const { lang, t } = useApp();
  const router = useRouter();

  const [name, setName] = useState('அர்ஜுன்');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [date, setDate] = useState('1995-05-15');
  const [time, setTime] = useState('08:30');
  const [unknownTime, setUnknownTime] = useState(false);
  const [ayanamsa, setAyanamsa] = useState<AyanamsaType>('lahiri');
  const [location, setLocation] = useState<LocationOption>({
    label: 'Chennai, Tamil Nadu, India',
    lat: 13.0827,
    lng: 80.2707,
    timezone: 'Asia/Kolkata',
  });

  const [loading, setLoading] = useState(false);
  const [locationConfirmed, setLocationConfirmed] = useState(true);
  const [error, setError] = useState<'place' | 'cast' | null>(null);
  const [result, setResult] = useState<FullChartResult | null>(null);
  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');

  const handleCast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!locationConfirmed) {
      setError('place');
      document.getElementById('birth-place')?.focus();
      return;
    }
    setResult(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/v1/chart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          gender,
          date,
          time: unknownTime ? '06:00' : time,
          unknownTime,
          place: location.label,
          lat: location.lat,
          lng: location.lng,
          timezone: location.timezone,
          ayanamsa,
        }),
      });
      if (!res.ok) throw new Error('Chart request failed');
      const data = await res.json() as FullChartResult;
      setResult(data);
      // The current chart is still useful if storage is unavailable.
      try { localStorage.setItem('vinnoli_active_profile', JSON.stringify(data.input)); } catch {}
    } catch {
      setError('cast');
    } finally {
      setLoading(false);
    }
  };

  const d1 = result?.shodasavarga.find((v) => v.meta.code === 'D1');
  const d9 = result?.shodasavarga.find((v) => v.meta.code === 'D9');

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <div className="vinoli-page-heading mb-8 text-center">
          <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
            {t('திருக்கணிதம் · இலவச ஜாதக கணிப்பு', 'THIRUKANITHAM · FREE JATHAGAM CALCULATOR')}
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            {t('உங்கள் பிறப்பு ஜாதகத்தைக் கணிக்கவும்', 'Cast Your Birth Chart')}
          </h1>
        </div>

        {/* FORM CARD */}
        <form
          onSubmit={handleCast}
          aria-busy={loading}
          className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6 shadow-sm"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="birth-name" className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                {t('பெயர்', 'Name')}
              </label>
              <input
                id="birth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-blue)]"
              />
            </div>

            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-xs font-semibold text-[var(--text-muted)]">
                {t('பாலினம்', 'Gender')}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'female', ta: 'பெண்', en: 'Female' },
                    { id: 'male', ta: 'ஆண்', en: 'Male' },
                    { id: 'other', ta: 'மற்றவை', en: 'Other' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGender(g.id)}
                    aria-pressed={gender === g.id}
                    className={`min-h-11 rounded-xl border px-1 py-2 text-xs font-semibold transition-colors ${
                      gender === g.id
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]'
                        : 'border-[var(--border-warm)] text-[var(--text-muted)]'
                    }`}
                  >
                    {t(g.ta, g.en)}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="birth-date" className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                {t('பிறந்த தேதி', 'Date of birth')}
              </label>
              <input
                id="birth-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-blue)]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <label htmlFor="birth-time" className="text-xs font-semibold text-[var(--text-muted)]">
                  {t('பிறந்த நேரம்', 'Time of birth')}
                </label>
                <label className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={unknownTime}
                    onChange={(e) => setUnknownTime(e.target.checked)}
                    className="rounded"
                  />
                  <span>{t('நேரம் தெரியாது', 'Time unknown')}</span>
                </label>
              </div>
              <input
                id="birth-time"
                type="time"
                value={time}
                disabled={unknownTime}
                onChange={(e) => setTime(e.target.value)}
                required
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-blue)] disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="birth-place" className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                {t('பிறந்த ஊர்', 'Birthplace')}
              </label>
              <LocationAutocomplete
                value={location}
                onChange={setLocation}
                inputId="birth-place"
                onSelectionValidityChange={(valid) => {
                  setLocationConfirmed(valid);
                  if (valid) setError((current) => current === 'place' ? null : current);
                }}
              />
            </div>

            <div>
              <label htmlFor="birth-ayanamsa" className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                {t('அயனாம்சம்', 'Ayanamsa')}
              </label>
              <select
                id="birth-ayanamsa"
                value={ayanamsa}
                onChange={(e) => setAyanamsa(e.target.value as AyanamsaType)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-blue)]"
              >
                <option value="lahiri">{t('லஹிரி (சித்ரபட்சம்)', 'Lahiri (Chitrapaksha)')}</option>
                <option value="kp">{t('கே.பி முறை (KP)', 'KP (Krishnamurti)')}</option>
                <option value="raman">{t('ராமன் (Raman)', 'Raman')}</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
              {locationConfirmed ? `${location.lat.toFixed(2)}°, ${location.lng.toFixed(2)}° · ${location.timezone}` : t('பட்டியலில் இருந்து ஊரைத் தேர்ந்தெடுக்கவும்', 'Select a place from the results')}
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-blue)] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{loading ? t('கணிக்கிறது...', 'Casting...') : t('ஜாதகம் கணி', 'Cast Chart')}</span>
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-3 text-sm">
              {error === 'place'
                ? t('ஜாதகம் கணிக்க, பட்டியலில் இருந்து பிறந்த ஊரைத் தேர்ந்தெடுக்கவும்.', 'Select your birthplace from the results before casting the chart.')
                : t('ஜாதகம் கணிக்க முடியவில்லை. மீண்டும் முயலுங்கள்.', 'Could not cast the chart. Please try again.')}
            </p>
          )}
        </form>

        {/* RESULT SECTION */}
        {result && d1 && d9 && (
          <div className="mt-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{result.input.name}</h2>
                <p className="font-mono-tabular text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  {result.input.date} · {result.input.time} · {result.input.place} · Ayanamsa {result.ayanamsaDeg}°
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStyleMode((s) => (s === 'south' ? 'north' : 'south'))}
                  className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold"
                >
                  {styleMode === 'south' ? t('வடஇந்திய முறை', 'Switch to North') : t('தென்னிந்திய முறை', 'Switch to South')}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/app/horoscope')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-blue)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <span>{t('முழு பணிமனையில் திற', 'Open in Full Workspace')}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <VedicChart
                title={t('ராசி கட்டம் (D1)', 'RASI (D1)')}
                subtitle={t('தென்னிந்திய · லஹிரி', 'SIDEREAL · LAHIRI')}
                centerTitle={result.input.name}
                centerSub={`${lang === 'ta' ? result.moonSign.ta : result.moonSign.en} · ${
                  lang === 'ta' ? result.nakshatra.ta : result.nakshatra.en
                }`}
                centerMeta={`${result.input.date} · ${result.input.time}`}
                lagnaSign={d1.lagnaSign}
                positions={d1.positions}
                placements={result.placements}
                styleMode={styleMode}
              />
              <VedicChart
                title={t('நவாம்சம் (D9)', 'NAVAMSA (D9)')}
                subtitle={t('திருமணம் & தர்மம்', 'MARRIAGE & DHARMA')}
                centerTitle={t('நவாம்சம்', 'Navamsa')}
                centerSub={lang === 'ta' ? `லக்னம்: ${result.placements.find((p) => p.id === 'La')?.signTa}` : ''}
                lagnaSign={d9.lagnaSign}
                positions={d9.positions}
                styleMode={styleMode}
              />
            </div>

            {/* 6 Summary Fact Cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: t('லக்னம்', 'Lagna'), val: lang === 'ta' ? result.ascendant.ta : result.ascendant.en },
                { label: t('சந்திர ராசி', 'Moon Rasi'), val: lang === 'ta' ? result.moonSign.ta : result.moonSign.en },
                {
                  label: t('ஜென்ம நட்சத்திரம்', 'Janma Nakshatra'),
                  val: `${lang === 'ta' ? result.nakshatra.ta : result.nakshatra.en} (${t('பாதம்', 'Pada')} ${result.nakshatra.pada})`,
                },
                { label: t('சூரிய ராசி', 'Sun Sign'), val: lang === 'ta' ? result.sunSign.ta : result.sunSign.en },
                {
                  label: t('வலிமையான கிரகம்', 'Strongest Planet'),
                  val: `${lang === 'ta' ? result.strongest.ta : result.strongest.en} (${result.strongest.score})`,
                },
                {
                  label: t('நடப்பு தசை · புத்தி', 'Current Dasha · Bhukti'),
                  val: lang === 'ta'
                    ? `${result.dasha.currentMahadasha.lordTa} · ${result.dasha.currentBhukti.lordTa}`
                    : `${result.dasha.currentMahadasha.lordEn} · ${result.dasha.currentBhukti.lordEn}`,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4"
                >
                  <p className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                    {card.label}
                  </p>
                  <p className="mt-1.5 text-base font-bold">{card.val}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
