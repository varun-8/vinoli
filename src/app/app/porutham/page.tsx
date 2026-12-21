'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, HeartHandshake, AlertTriangle, XCircle } from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { useApp } from '@/components/I18nProvider';
import { NAKSHATRAS, RASIS } from '@/lib/vedic/constants';
import { PoruthamResult } from '@/lib/vedic/porutham';

export default function PoruthamPage() {
  const { lang, t } = useApp();
  const [brideNak, setBrideNak] = useState(12); // Hasta
  const [brideRasi, setBrideRasi] = useState(5); // Virgo
  const [groomNak, setGroomNak] = useState(16); // Anuradha
  const [groomRasi, setGroomRasi] = useState(7); // Scorpio
  const [retry, setRetry] = useState(0);
  const [load, setLoad] = useState<{ key: string; data: PoruthamResult | null } | null>(null);
  const requestKey = `${brideNak}:${brideRasi}:${groomNak}:${groomRasi}:${retry}`;
  const result = load?.key === requestKey ? load.data : null;
  const failed = load?.key === requestKey && !load.data;

  useEffect(() => {
    const abort = new AbortController();

    fetch('/api/v1/porutham', {
      method: 'POST',
      signal: abort.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brideNakIdx: brideNak, brideRasiIdx: brideRasi,
        groomNakIdx: groomNak, groomRasiIdx: groomRasi,
      }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not calculate');
        return await response.json() as PoruthamResult;
      })
      .then((data) => { if (!abort.signal.aborted) setLoad({ key: requestKey, data }); })
      .catch(() => { if (!abort.signal.aborted) setLoad({ key: requestKey, data: null }); });
    return () => abort.abort();
  }, [brideNak, brideRasi, groomNak, groomRasi, requestKey]);

  return (
    <WorkspaceShell
      profileName={t('திருமண 10 பொருத்தம்', '10-Porutham Matching')}
      profileSub={t('தசப் பொருத்த ஆய்வு · ரஜ்ஜு & வேதை', 'Classical Tamil Dasa Porutham')}
    >
      <div className="space-y-6">
        <div className="vinoli-page-heading">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HeartHandshake className="h-6 w-6 shrink-0 text-[var(--accent-blue)]" />
            <span>{t('திருமண தசப் பொருத்தம் (10 Porutham)', 'Marriage Matching (10 Porutham)')}</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {t(
              'பெண் மற்றும் ஆண் நட்சத்திரம், ராசியைத் தேர்ந்தெடுக்கவும் — உடனடி 10 பொருத்த முடிவுகள்.',
              'Select Bride & Groom Nakshatra and Rasi for instant classical 10-Porutham verification.'
            )}
          </p>
        </div>

        {/* Selectors */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 space-y-3">
            <p className="font-mono-tabular text-xs font-semibold uppercase tracking-widest text-[var(--accent-blue)]">
              {t('மணமகள் (Bride)', 'BRIDE')}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="brideNak" className="mb-1 block text-xs text-[var(--text-muted)]">
                  {t('நட்சத்திரம்', 'Nakshatra')}
                </label>
                <select
                  id="brideNak"
                  value={brideNak}
                  onChange={(e) => setBrideNak(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {NAKSHATRAS.map((n) => (
                    <option key={n.index} value={n.index}>
                      {lang === 'ta' ? n.ta : n.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brideRasi" className="mb-1 block text-xs text-[var(--text-muted)]">
                  {t('ராசி', 'Rasi')}
                </label>
                <select
                  id="brideRasi"
                  value={brideRasi}
                  onChange={(e) => setBrideRasi(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {RASIS.map((r) => (
                    <option key={r.index} value={r.index}>
                      {lang === 'ta' ? r.ta : r.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 space-y-3">
            <p className="font-mono-tabular text-xs font-semibold uppercase tracking-widest text-emerald-600">
              {t('மணமகன் (Groom)', 'GROOM')}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="groomNak" className="mb-1 block text-xs text-[var(--text-muted)]">
                  {t('நட்சத்திரம்', 'Nakshatra')}
                </label>
                <select
                  id="groomNak"
                  value={groomNak}
                  onChange={(e) => setGroomNak(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {NAKSHATRAS.map((n) => (
                    <option key={n.index} value={n.index}>
                      {lang === 'ta' ? n.ta : n.en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="groomRasi" className="mb-1 block text-xs text-[var(--text-muted)]">
                  {t('ராசி', 'Rasi')}
                </label>
                <select
                  id="groomRasi"
                  value={groomRasi}
                  onChange={(e) => setGroomRasi(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                >
                  {RASIS.map((r) => (
                    <option key={r.index} value={r.index}>
                      {lang === 'ta' ? r.ta : r.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Score Banner */}
        {failed ? (
          <div role="alert" className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 text-sm">
            <p>{t('பொருத்தம் கணிக்க முடியவில்லை.', 'Could not load matching results.')}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-2 min-h-11 rounded-xl bg-[var(--accent-blue-soft)] px-4 font-semibold text-[var(--accent-blue)]">{t('மீண்டும் முயலுங்கள்', 'Try again')}</button>
          </div>
        ) : !result ? (
          <p role="status" className="py-5 text-sm text-[var(--text-muted)]">{t('பொருத்தம் கணிக்கப்படுகிறது…', 'Calculating matching results…')}</p>
        ) : null}
        {result && (
          <>
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  {t('மொத்த பொருத்த மதிப்பெண்', 'TOTAL PORUTHAM SCORE')}
                </p>
                <p className="mt-1 text-3xl font-bold">
                  {result.totalScore} / {result.maxScore}{' '}
                  <span className="text-base font-semibold text-[var(--accent-blue)]">
                    · {lang === 'ta' ? result.verdictTa : result.verdictEn}
                  </span>
                </p>
              </div>
              <div className="w-full sm:w-64 h-3 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-blue)] transition-all"
                  style={{ width: `${(result.totalScore / 10) * 100}%` }}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {result.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4"
                >
                  <div>
                    <p className="text-sm font-bold">{lang === 'ta' ? item.nameTa : item.nameEn}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {lang === 'ta' ? item.noteTa : item.noteEn}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {item.status === 'match' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t('உண்டு', 'Match')}
                      </span>
                    )}
                    {item.status === 'partial' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" /> {t('மத்திமம்', 'Partial')}
                      </span>
                    )}
                    {item.status === 'mismatch' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> {t('இல்லை', 'Avoid')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
