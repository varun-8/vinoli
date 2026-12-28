'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Sun } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useApp } from '@/components/I18nProvider';
import { POPULAR_CITIES } from '@/lib/vedic/constants';
import { addDaysStr, localDateOf } from '@/lib/vedic/ephemeris';
import { PanchangamResult } from '@/lib/vedic/panchangam';

export default function PanchangamPage() {
  const { lang, t } = useApp();
  const [cityIdx, setCityIdx] = useState(0);
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [retry, setRetry] = useState(0);
  const [clock, setClock] = useState<Date | null>(null);
  const dateStr = clock && addDaysStr(localDateOf(clock, POPULAR_CITIES[cityIdx].timezone), dayOffset);

  useEffect(() => {
    const sync = () => setClock(new Date());
    sync();
    const timer = window.setInterval(sync, 30_000);
    window.addEventListener('focus', sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', sync);
    };
  }, []);
  const [load, setLoad] = useState<{ key: string; data: PanchangamResult | null } | null>(null);
  const requestKey = `${cityIdx}:${dateStr}:${retry}`;
  const data = load?.key === requestKey ? load.data : null;
  const failed = load?.key === requestKey && !load.data;

  useEffect(() => {
    if (!dateStr) return;
    const abort = new AbortController();
    const city = POPULAR_CITIES[cityIdx];
    fetch(`/api/v1/panchangam?lat=${city.lat}&lng=${city.lng}&tz=${encodeURIComponent(city.timezone)}&date=${dateStr}`, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not calculate');
        return await response.json() as PanchangamResult;
      })
      .then((data) => { if (!abort.signal.aborted) setLoad({ key: requestKey, data }); })
      .catch(() => { if (!abort.signal.aborted) setLoad({ key: requestKey, data: null }); });
    return () => abort.abort();
  }, [cityIdx, dateStr, requestKey]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 space-y-8">
        <div className="vinoli-page-heading flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
              {t('திருக்கணிதம் · தினசரி தமிழ் பஞ்சாங்கம்', 'THIRUKANITHAM · DAILY TAMIL PANCHANGAM')}
            </p>
            <h1 className="mt-1 text-3xl font-bold">
              {t('பஞ்சாங்கம், நல்ல நேரம் & ஹோரை', 'Panchangam, Nalla Neram & Horai')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t('பஞ்சாங்க ஊர்', 'Almanac location')}
              value={cityIdx}
              onChange={(e) => setCityIdx(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold"
            >
              {POPULAR_CITIES.map((c, idx) => (
                <option key={c.label} value={idx}>
                  {c.label}
                </option>
              ))}
            </select>

            <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDayOffset(0)}
                aria-pressed={dayOffset === 0}
                className={`min-h-10 rounded-lg px-3 py-1.5 ${dayOffset === 0 ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                {t('இன்று', 'Today')}
              </button>
              <button
                type="button"
                onClick={() => setDayOffset(1)}
                aria-pressed={dayOffset === 1}
                className={`min-h-10 rounded-lg px-3 py-1.5 ${dayOffset === 1 ? 'bg-[var(--bg-surface)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                {t('நாளை', 'Tomorrow')}
              </button>
            </div>
          </div>
        </div>

        {failed ? (
          <div role="alert" className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 text-sm">
            <p>{t('பஞ்சாங்கம் கிடைக்கவில்லை.', 'Could not load the almanac.')}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-2 min-h-11 rounded-xl bg-[var(--accent-blue-soft)] px-4 font-semibold text-[var(--accent-blue)]">{t('மீண்டும் முயலுங்கள்', 'Try again')}</button>
          </div>
        ) : data ? (
          <>
            {/* Five Limbs + Sunrise/Sunset */}
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: t('கிழமை', 'Vara'), val: lang === 'ta' ? data.vara.ta : data.vara.en },
                {
                  label: t('திதி', 'Tithi'),
                  val: `${lang === 'ta' ? data.tithi.ta : data.tithi.en} (${lang === 'ta' ? data.tithi.pakshaTa : data.tithi.pakshaEn})`,
                },
                { label: t('நட்சத்திரம்', 'Nakshatra'), val: lang === 'ta' ? data.nakshatra.ta : data.nakshatra.en },
                { label: t('யோகம்', 'Yoga'), val: lang === 'ta' ? data.yoga.ta : data.yoga.en },
                { label: t('கரணம்', 'Karana'), val: lang === 'ta' ? data.karana.ta : data.karana.en },
                {
                  label: t('சூரிய உதயம் / அஸ்தமனம்', 'Sunrise / Sunset'),
                  val: `${data.sunrise} / ${data.sunset}`,
                },
              ].map((c) => (
                <div key={c.label} className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">{c.label}</p>
                  <p className="mt-1.5 text-sm font-bold">{c.val}</p>
                </div>
              ))}
            </div>

            {/* Inauspicious & Abhijit Windows */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{t('ராகு காலம்', 'Rahu Kalam')}</p>
                <p className="mt-1 font-mono-tabular text-base font-bold">
                  {data.rahuKalam.start} – {data.rahuKalam.end}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{t('எமகண்டம்', 'Yamagandam')}</p>
                <p className="mt-1 font-mono-tabular text-base font-bold">
                  {data.yamagandam.start} – {data.yamagandam.end}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--text-muted)]">{t('குளிகை', 'Kuligai')}</p>
                <p className="mt-1 font-mono-tabular text-base font-bold">
                  {data.kuligai.start} – {data.kuligai.end}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{t('அபிஜித் முகூர்த்தம்', 'Abhijit Muhurta')}</p>
                <p className="mt-1 font-mono-tabular text-base font-bold">
                  {data.abhijit.start} – {data.abhijit.end}
                </p>
              </div>
            </div>

            {/* Gowri Nalla Neram */}
            <section className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Sun className="h-5 w-5 text-amber-500" />
                <span>{t('கௌரி நல்ல நேரம் (பகல் 8 பகுதிகள்)', 'Gowri Panchangam (Daytime)')}</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.gowriNallaNeram.map((slot) => (
                  <div
                    key={slot.index}
                    className={`rounded-xl border p-3 ${
                      slot.quality === 'good'
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/30 bg-rose-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{lang === 'ta' ? slot.nameTa : slot.nameEn}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          slot.quality === 'good' ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {slot.quality === 'good' ? t('நல்லது', 'Good') : t('தவிர்க்கவும்', 'Avoid')}
                      </span>
                    </div>
                    <p className="mt-1 font-mono-tabular text-xs text-[var(--text-muted)]">
                      {slot.startTime} – {slot.endTime}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 24 Planetary Horai */}
            <section className="rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Clock className="h-5 w-5 text-[var(--accent-blue)]" />
                <span>{t('24 கிரக ஹோரைகள் (பகல் & இரவு)', '24 Planetary Horai (Day & Night)')}</span>
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.horai.map((h) => (
                  <div
                    key={h.index}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                      h.isCurrent
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] ring-1 ring-[var(--accent-blue)]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-subtle)]/30'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-sm">
                        {lang === 'ta' ? `${h.lordTa} ஹோரை` : `${h.lordEn} Horai`}
                      </span>
                      <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                        {h.isDay ? t('பகல்', 'Day') : t('இரவு', 'Night')} · {h.startTime} – {h.endTime}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        h.isCurrent
                          ? 'bg-[var(--accent-blue)] text-white'
                          : h.quality === 'good'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : h.quality === 'avoid'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      {h.isCurrent ? t('இப்போது', 'NOW') : h.quality === 'good' ? t('சுபம்', 'Good') : h.quality === 'avoid' ? t('கவனம்', 'Avoid') : t('சமம்', 'Neutral')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div role="status" className="py-16 text-center text-sm text-[var(--text-muted)]">
            {t('பஞ்சாங்கம் கணிக்கப்படுகிறது...', 'Computing live panchangam...')}
          </div>
        )}
      </main>
    </div>
  );
}
