'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Compass,
  Download,
  Eye,
  FileText,
  Grid,
  Layers,
  LayoutGrid,
  Printer,
  Sparkles,
} from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { useApp } from '@/components/I18nProvider';
import { VedicChart } from '@/components/VedicChart';
import { FullChartResult, TransitItem } from '@/lib/vedic/chart';

type TabId = 'overview' | 'charts' | 'strengths' | 'yogas' | 'dasa' | 'predictions' | 'transits' | 'export';

export default function HoroscopeWorkspacePage() {
  const { lang, t } = useApp();
  const [tab, setTab] = useState<TabId>('overview');
  const [chart, setChart] = useState<FullChartResult | null>(null);
  const [transits, setTransits] = useState<TransitItem[]>([]);
  const [styleMode, setStyleMode] = useState<'south' | 'north'>('south');
  const [vargaView, setVargaView] = useState<'focus' | 'grid'>('focus');
  const [selectedVarga, setSelectedVarga] = useState('D1');
  const [selectedMahaIdx, setSelectedMahaIdx] = useState(0);

  useEffect(() => {
    const load = async () => {
      const saved = localStorage.getItem('vinnoli_active_profile');
      let chartData: FullChartResult | null = null;
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          const res = await fetch('/api/v1/chart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed),
          });
          if (res.ok) chartData = await res.json();
        } catch {
          // fallback to sample
        }
      }
      if (!chartData) {
        const res = await fetch('/api/v1/chart');
        if (res.ok) chartData = await res.json();
      }
      if (chartData) {
        setChart(chartData);
        const curIdx = chartData.dasha.mahadashas.findIndex(
          (m) => m.lord === chartData!.dasha.currentMahadasha.lord && m.startIso === chartData!.dasha.currentMahadasha.startIso
        );
        if (curIdx >= 0) setSelectedMahaIdx(curIdx);

        const tRes = await fetch(
          `/api/v1/transits?moonSign=${chartData.moonSign.index}&lagnaSign=${chartData.ascendant.index}`
        );
        if (tRes.ok) {
          const tData = await tRes.json();
          setTransits(tData.transits || []);
        }
      }
    };
    load();
  }, []);

  const tabs: { id: TabId; icon: React.ComponentType<{ className?: string }>; ta: string; en: string }[] = [
    { id: 'overview', icon: LayoutGrid, ta: 'சுருக்கம்', en: 'Overview' },
    { id: 'charts', icon: Grid, ta: 'கட்டங்கள் (16)', en: 'Charts' },
    { id: 'strengths', icon: Sparkles, ta: 'கிரக பலம்', en: 'Strengths' },
    { id: 'yogas', icon: Layers, ta: 'யோகங்கள்', en: 'Yogas' },
    { id: 'dasa', icon: Eye, ta: 'தசா புத்தி', en: 'Dasa' },
    { id: 'predictions', icon: FileText, ta: 'பலன்கள்', en: 'Predictions' },
    { id: 'transits', icon: ArrowRight, ta: 'கோசாரம்', en: 'Transits' },
    { id: 'export', icon: Download, ta: 'ஏற்றுமதி', en: 'Export' },
  ];

  const d1 = chart?.shodasavarga.find((v) => v.meta.code === 'D1');
  const d9 = chart?.shodasavarga.find((v) => v.meta.code === 'D9');
  const activeVarga = chart?.shodasavarga.find((v) => v.meta.code === selectedVarga) || d1;

  return (
    <WorkspaceShell
      profileName={chart?.input.name || 'ஆதித்யா குருஜி'}
      profileSub={
        chart
          ? `${lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en} · ${
              lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en
            }`
          : '...'
      }
    >
      {/* Horizontal Workspace Tabs */}
      <div className="mb-6 flex items-center gap-1 overflow-x-auto border-b border-[var(--border-warm)] pb-1">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                active
                  ? 'border-[var(--accent-blue)] text-[var(--accent-blue)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t(item.ta, item.en)}</span>
            </button>
          );
        })}
      </div>

      {!chart ? (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          {t('ஜாதகம் கணிக்கப்படுகிறது...', 'Loading horoscope workspace...')}
        </div>
      ) : (
        <div className="space-y-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && d1 && d9 && (
            <>
              <div className="vinoli-chart-summary rounded-3xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <p className="font-mono-tabular text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  {t('ஜாதகர் · பிறப்பு விபரம்', 'NATIVE · BIRTH CHART')}
                </p>
                <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{chart.input.name}</h1>
                <div className="mt-3 flex flex-wrap gap-6 text-xs text-[var(--text-muted)]">
                  <div>
                    <span className="font-mono-tabular uppercase block text-[10px]">{t('பிறந்த தேதி', 'BORN')}</span>
                    <strong className="text-[var(--text-primary)]">{chart.input.date}</strong>
                  </div>
                  <div>
                    <span className="font-mono-tabular uppercase block text-[10px]">{t('நேரம்', 'TIME')}</span>
                    <strong className="text-[var(--text-primary)]">{chart.input.time}</strong>
                  </div>
                  <div>
                    <span className="font-mono-tabular uppercase block text-[10px]">{t('இடம்', 'PLACE')}</span>
                    <strong className="text-[var(--text-primary)]">{chart.input.place}</strong>
                  </div>
                  <div>
                    <span className="font-mono-tabular uppercase block text-[10px]">{t('அயனாம்சம்', 'AYANAMSA')}</span>
                    <strong className="font-mono-tabular text-[var(--text-primary)]">{chart.ayanamsaDeg}°</strong>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">{t('சூரிய ராசி', 'SUN SIGN')}</p>
                    <p className="mt-1 font-bold">{chart.sunSign.symbol} {lang === 'ta' ? chart.sunSign.ta : chart.sunSign.en}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">{t('சந்திர ராசி', 'MOON SIGN')}</p>
                    <p className="mt-1 font-bold">{chart.moonSign.symbol} {lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--accent-blue)]/30 bg-[var(--accent-blue-soft)] p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--accent-blue)]">{t('லக்னம்', 'ASCENDANT')}</p>
                    <p className="mt-1 font-bold text-[var(--accent-blue)]">{chart.ascendant.symbol} {lang === 'ta' ? chart.ascendant.ta : chart.ascendant.en}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-subtle)]/40 p-3">
                    <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">{t('நட்சத்திரம்', 'NAKSHATRA')}</p>
                    <p className="mt-1 font-bold">{lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en} ({chart.nakshatra.pada})</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <VedicChart
                  title={t('ராசி கட்டம் (D1)', 'RASI (D1)')}
                  subtitle={t('தென்னிந்திய · லஹிரி', 'SOUTH · LAHIRI')}
                  centerTitle={chart.input.name}
                  centerSub={`${lang === 'ta' ? chart.moonSign.ta : chart.moonSign.en} · ${lang === 'ta' ? chart.nakshatra.ta : chart.nakshatra.en}`}
                  lagnaSign={d1.lagnaSign}
                  positions={d1.positions}
                  placements={chart.placements}
                  styleMode={styleMode}
                />
                <VedicChart
                  title={t('நவாம்சம் (D9)', 'NAVAMSA (D9)')}
                  subtitle={t('திருமணம் & தர்மம்', 'MARRIAGE & DHARMA')}
                  centerTitle={t('நவாம்சம்', 'Navamsa')}
                  lagnaSign={d9.lagnaSign}
                  positions={d9.positions}
                  styleMode={styleMode}
                />
              </div>
            </>
          )}

          {/* TAB 2: CHARTS (16 SHODASAVARGA) */}
          {tab === 'charts' && activeVarga && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setVargaView('focus')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      vargaView === 'focus' ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]' : 'border-[var(--border-warm)]'
                    }`}
                  >
                    {t('முதன்மை பார்வை', 'Focus')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVargaView('grid')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      vargaView === 'grid' ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]' : 'border-[var(--border-warm)]'
                    }`}
                  >
                    {t('16 வர்க்க கட்டங்கள்', 'Grid (16 Vargas)')}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setStyleMode((s) => (s === 'south' ? 'north' : 'south'))}
                  className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold"
                >
                  {styleMode === 'south' ? t('வடஇந்திய முறை', 'North Indian') : t('தென்னிந்திய முறை', 'South Indian')}
                </button>
              </div>

              {vargaView === 'focus' ? (
                <div className="grid gap-6 md:grid-cols-12">
                  <div className="md:col-span-7">
                    <VedicChart
                      title={lang === 'ta' ? activeVarga.meta.ta : `${activeVarga.meta.en} (${activeVarga.meta.code})`}
                      subtitle={lang === 'ta' ? activeVarga.meta.domainTa : activeVarga.meta.domainEn}
                      centerTitle={activeVarga.meta.code}
                      centerSub={lang === 'ta' ? activeVarga.meta.ta : activeVarga.meta.en}
                      lagnaSign={activeVarga.lagnaSign}
                      positions={activeVarga.positions}
                      placements={activeVarga.meta.code === 'D1' ? chart.placements : undefined}
                      styleMode={styleMode}
                    />
                  </div>
                  <div className="md:col-span-5 grid grid-cols-2 gap-2 max-h-[480px] overflow-y-auto pr-1">
                    {chart.shodasavarga.map((v) => (
                      <button
                        key={v.meta.code}
                        type="button"
                        onClick={() => setSelectedVarga(v.meta.code)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          selectedVarga === v.meta.code
                            ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)]'
                            : 'border-[var(--border-warm)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <p className="font-mono-tabular text-xs font-bold">{v.meta.code}</p>
                        <p className="text-xs font-semibold truncate">{lang === 'ta' ? v.meta.ta : v.meta.en}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chart.shodasavarga.map((v) => (
                    <VedicChart
                      key={v.meta.code}
                      title={lang === 'ta' ? v.meta.ta : `${v.meta.en} (${v.meta.code})`}
                      centerTitle={v.meta.code}
                      lagnaSign={v.lagnaSign}
                      positions={v.positions}
                      styleMode={styleMode}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: STRENGTHS */}
          {tab === 'strengths' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-emerald-700 dark:text-emerald-300">
                    {t('மிக வலிமையான கிரகம்', 'STRONGEST PLANET')}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {lang === 'ta' ? chart.strongest.ta : chart.strongest.en} · {chart.strongest.score}
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-rose-700 dark:text-rose-300">
                    {t('கவனிக்க வேண்டிய கிரகம்', 'WEAKEST PLANET')}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {lang === 'ta' ? chart.weakest.ta : chart.weakest.en} · {chart.weakest.score}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-subtle)]/50 font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3">{t('கிரகம்', 'Graha')}</th>
                      <th className="px-4 py-3">{t('ராசி / பாகை', 'Sign / Deg')}</th>
                      <th className="px-4 py-3">{t('நிலை', 'Dignity')}</th>
                      <th className="px-4 py-3">{t('சுபம் / பாபம் / சூட்சுமம்', 'Sub / Pap / Suk')}</th>
                      <th className="px-4 py-3">{t('மதிப்பெண்', 'Score')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-warm)]">
                    {chart.placements
                      .filter((p) => p.id !== 'La')
                      .map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-bold" style={{ color: p.color }}>
                            {lang === 'ta' ? p.ta : p.en} {p.retrograde && p.id !== 'Ra' && p.id !== 'Ke' ? '℞' : ''}
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-xs">
                            {lang === 'ta' ? p.signTa : p.signEn} · {p.degFormatted} (H{p.house})
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium">
                              {lang === 'ta' ? p.dignityTa : p.dignity}
                            </span>
                            {p.combust && (
                              <span className="ml-1.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-600">
                                {t('அஸ்தங்கம்', 'Combust')}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-xs text-[var(--text-muted)]">
                            +{p.subhatvam} / -{p.papatvam} / {p.sukshuma >= 0 ? `+${p.sukshuma}` : p.sukshuma}
                          </td>
                          <td className="px-4 py-3 font-bold">
                            {p.score} · {lang === 'ta' ? p.verdictTa : p.verdict}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: YOGAS */}
          {tab === 'yogas' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5">
                <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  {t('ராஜயோக 10 கூறுகள்', 'RAJA YOGA CONSTELLATION TRACKER')}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {chart.rajaComponents.map((c) => (
                    <div
                      key={c.house}
                      className={`rounded-xl border p-2.5 text-xs ${
                        c.active
                          ? 'border-emerald-500/40 bg-emerald-500/10 font-semibold'
                          : 'border-[var(--border-warm)] opacity-60'
                      }`}
                    >
                      {lang === 'ta' ? c.labelTa : c.labelEn}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {chart.yogas.map((y) => (
                  <div
                    key={y.id}
                    className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold">{lang === 'ta' ? y.nameTa : y.nameEn}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          y.category === 'Dosha'
                            ? y.present
                              ? 'bg-rose-500/15 text-rose-600'
                              : 'bg-emerald-500/15 text-emerald-600'
                            : 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]'
                        }`}
                      >
                        {y.present ? t('உள்ளது', 'Active') : t('இல்லை', 'Clear')}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      {lang === 'ta' ? y.descriptionTa : y.descriptionEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: DASA */}
          {tab === 'dasa' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--accent-blue)]/30 bg-[var(--accent-blue-soft)] p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-[var(--accent-blue)]">
                    {t('மகா தசை', 'MAHADASHA')}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {lang === 'ta' ? chart.dasha.currentMahadasha.lordTa : chart.dasha.currentMahadasha.lordEn}
                  </p>
                  <p className="mt-1 font-mono-tabular text-xs opacity-80">
                    {chart.dasha.currentMahadasha.startIso.slice(0, 10)} → {chart.dasha.currentMahadasha.endIso.slice(0, 10)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                    {t('புத்தி (அந்தர்தசை)', 'BHUKTI')}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {lang === 'ta' ? chart.dasha.currentBhukti.lordTa : chart.dasha.currentBhukti.lordEn}
                  </p>
                  <p className="mt-1 font-mono-tabular text-xs text-[var(--text-muted)]">
                    {chart.dasha.currentBhukti.startIso.slice(0, 10)} → {chart.dasha.currentBhukti.endIso.slice(0, 10)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4">
                  <p className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
                    {t('அந்தரம்', 'ANTARAM')}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {lang === 'ta' ? chart.dasha.currentAntaram.lordTa : chart.dasha.currentAntaram.lordEn}
                  </p>
                  <p className="mt-1 font-mono-tabular text-xs text-[var(--text-muted)]">
                    {chart.dasha.currentAntaram.startIso.slice(0, 10)} → {chart.dasha.currentAntaram.endIso.slice(0, 10)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-2">
                {chart.dasha.mahadashas.map((m, idx) => (
                  <button
                    key={m.lord + m.startIso}
                    type="button"
                    onClick={() => setSelectedMahaIdx(idx)}
                    className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold ${
                      selectedMahaIdx === idx
                        ? 'border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]'
                        : 'border-[var(--border-warm)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {lang === 'ta' ? m.lordTa : m.lordEn} ({m.startIso.slice(0, 4)}–{m.endIso.slice(0, 4)})
                  </button>
                ))}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {chart.dasha.mahadashas[selectedMahaIdx]?.subPeriods?.map((b) => (
                  <div
                    key={b.lord + b.startIso}
                    className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-3 text-xs"
                  >
                    <p className="font-bold text-sm">{lang === 'ta' ? `${b.lordTa} புத்தி` : `${b.lordEn} Bhukti`}</p>
                    <p className="mt-1 font-mono-tabular text-[var(--text-muted)]">
                      {b.startIso.slice(0, 10)} → {b.endIso.slice(0, 10)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: PREDICTIONS */}
          {tab === 'predictions' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  titleTa: `நடப்பு ${chart.dasha.currentMahadasha.lordTa} தசை பலன்`,
                  titleEn: `Current ${chart.dasha.currentMahadasha.lordEn} Mahadasha`,
                  bodyTa: `${chart.dasha.currentMahadasha.lordTa} மகா தசையில் ${chart.dasha.currentBhukti.lordTa} புத்தி நடைபெறுகிறது. வலிமையான ${chart.strongest.ta} (மதிப்பெண் ${chart.strongest.score}) தொழில் மற்றும் நிதி வளர்ச்சிக்கு துணை நிற்பார்.`,
                  bodyEn: `Running ${chart.dasha.currentMahadasha.lordEn} Mahadasha and ${chart.dasha.currentBhukti.lordEn} Bhukti. Your strongest planet ${chart.strongest.en} (score ${chart.strongest.score}) supports steady progress.`,
                },
                {
                  titleTa: 'லக்ன மற்றும் ராசி பலம்',
                  titleEn: 'Lagna & Moon Sign Insights',
                  bodyTa: `${chart.ascendant.ta} லக்னம் மற்றும் ${chart.moonSign.ta} ராசி (${chart.nakshatra.ta} நட்சத்திரம்). முக்கிய முடிவுகளை சுப ஹோரைகளில் எடுப்பது நன்மை தரும்.`,
                  bodyEn: `${chart.ascendant.en} Ascendant with ${chart.moonSign.en} Moon in ${chart.nakshatra.en}. Important initiatives align well with Jupiter/Venus Horai.`,
                },
              ].map((card) => (
                <div key={card.titleEn} className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5">
                  <h3 className="font-bold text-base">{t(card.titleTa, card.titleEn)}</h3>
                  <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{t(card.bodyTa, card.bodyEn)}</p>
                </div>
              ))}
            </div>
          )}

          {/* TAB 7: TRANSITS (GOCHARA) */}
          {tab === 'transits' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                <Activity className="h-4 w-4 text-[var(--accent-blue)]" />
                <span>
                  {t(
                    `இன்றைய நேரடி கோசாரம் (${chart.moonSign.ta} ராசி அடிப்படையில்)`,
                    `Live Gochara Transits anchored to ${chart.moonSign.en} Moon`
                  )}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {transits.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm" style={{ color: tr.color }}>
                        {lang === 'ta' ? tr.ta : tr.en} {tr.retrograde && tr.id !== 'Ra' && tr.id !== 'Ke' ? '℞' : ''}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          tr.status === 'Favourable'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : tr.status === 'Challenging'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {lang === 'ta' ? tr.statusTa : tr.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium">
                      {lang === 'ta' ? tr.signTa : tr.signEn} · {tr.degFormatted}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {lang === 'ta' ? tr.nakshatraTa : tr.nakshatraEn} · H{tr.houseFromMoon} {t('ராசியில் இருந்து', 'from Moon')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: EXPORT */}
          {tab === 'export' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 text-left hover:bg-[var(--bg-subtle)]"
              >
                <div>
                  <p className="font-bold">{t('ஜாதகம் அச்சிடு / PDF', 'Print / Save PDF')}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t('உங்கள் உலாவியில் PDF ஆக சேமிக்கவும்', 'Print or save clean horoscope report as PDF')}
                  </p>
                </div>
                <Printer className="h-5 w-5 text-[var(--accent-blue)]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(chart, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `vinnoli-${chart.input.date}.json`;
                  a.click();
                }}
                className="flex items-center justify-between rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-5 text-left hover:bg-[var(--bg-subtle)]"
              >
                <div>
                  <p className="font-bold">{t('JSON தரவு பதிவிறக்கம்', 'Download Raw JSON')}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t('React Native / API சோதனைக்கான முழு தரவு', 'Full calculated payload for React Native / API')}
                  </p>
                </div>
                <Compass className="h-5 w-5 text-[var(--accent-blue)]" />
              </button>
            </div>
          )}
        </div>
      )}
    </WorkspaceShell>
  );
}
