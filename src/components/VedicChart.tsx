'use client';

import React, { useState } from 'react';
import { GRAHAS, GrahaId, RASIS } from '@/lib/vedic/constants';
import { GrahaPlacement } from '@/lib/vedic/strengths';
import { useApp } from './I18nProvider';

interface VedicChartProps {
  title: string;
  subtitle?: string;
  centerTitle?: string;
  centerSub?: string;
  centerMeta?: string;
  lagnaSign: number; // 0..11
  positions: Record<string, number>; // GrahaId -> 0..11 sign
  placements?: GrahaPlacement[]; // Optional detailed degrees & drishti
  styleMode?: 'south' | 'north';
  compact?: boolean;
}

// South Indian 4x4 grid mapping: [row, col] -> signIndex (0=Aries .. 11=Pisces)
const SOUTH_GRID: { r: number; c: number; sign: number }[] = [
  { r: 0, c: 0, sign: 11 }, // Pisces
  { r: 0, c: 1, sign: 0 },  // Aries
  { r: 0, c: 2, sign: 1 },  // Taurus
  { r: 0, c: 3, sign: 2 },  // Gemini
  { r: 1, c: 3, sign: 3 },  // Cancer
  { r: 2, c: 3, sign: 4 },  // Leo
  { r: 3, c: 3, sign: 5 },  // Virgo
  { r: 3, c: 2, sign: 6 },  // Libra
  { r: 3, c: 1, sign: 7 },  // Scorpio
  { r: 3, c: 0, sign: 8 },  // Sagittarius
  { r: 2, c: 0, sign: 9 },  // Capricorn
  { r: 1, c: 0, sign: 10 }, // Aquarius
];

// North Indian 12 house center coordinates inside a 400x400 viewBox
const NORTH_HOUSE_CENTERS: Record<number, { x: number; y: number }> = {
  1: { x: 200, y: 105 },
  2: { x: 100, y: 45 },
  3: { x: 45, y: 105 },
  4: { x: 100, y: 200 },
  5: { x: 45, y: 295 },
  6: { x: 100, y: 355 },
  7: { x: 200, y: 295 },
  8: { x: 300, y: 355 },
  9: { x: 355, y: 295 },
  10: { x: 300, y: 200 },
  11: { x: 355, y: 105 },
  12: { x: 300, y: 45 },
};

export function VedicChart({
  title,
  subtitle,
  centerTitle,
  centerSub,
  centerMeta,
  lagnaSign,
  positions,
  placements,
  styleMode = 'south',
  compact = false,
}: VedicChartProps) {
  const { lang, t } = useApp();
  const [selectedGraha, setSelectedGraha] = useState<GrahaId | null>(null);

  const placementMap = new Map<string, GrahaPlacement>();
  placements?.forEach((p) => placementMap.set(p.id, p));

  const selectedPlacement = selectedGraha ? placementMap.get(selectedGraha) : undefined;
  const aspectedHouses = new Set<number>(selectedPlacement?.drishtiHouses || []);

  // Group grahas by signIndex
  const bySign: Record<number, GrahaId[]> = {};
  for (let i = 0; i < 12; i++) bySign[i] = [];
  for (const [id, sign] of Object.entries(positions)) {
    if (bySign[sign]) bySign[sign].push(id as GrahaId);
  }

  const handleGrahaClick = (e: React.MouseEvent, id: GrahaId) => {
    e.stopPropagation();
    if (id === 'La') return;
    setSelectedGraha((prev) => (prev === id ? null : id));
  };

  return (
    <div
      onClick={() => setSelectedGraha(null)}
      className="rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-4 shadow-sm transition-colors"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-widest text-[var(--text-muted)]">
          {title}
        </span>
        {subtitle && (
          <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {subtitle}
          </span>
        )}
      </div>

      {styleMode === 'south' ? (
        <div
          className={`relative grid grid-cols-4 grid-rows-4 border border-[var(--border-warm)] rounded-lg overflow-hidden ${
            compact ? 'aspect-square text-xs' : 'aspect-square'
          }`}
        >
          {/* 12 outer cells */}
          {SOUTH_GRID.map(({ r, c, sign }) => {
            const house = ((sign - lagnaSign + 12) % 12) + 1;
            const isLagna = sign === lagnaSign;
            const isAspected = aspectedHouses.has(house);
            const grahas = bySign[sign] || [];
            const rasi = RASIS[sign];

            return (
              <div
                key={sign}
                style={{ gridRow: r + 1, gridColumn: c + 1 }}
                className={`relative flex flex-col justify-between border border-[var(--border-warm)]/70 p-1.5 sm:p-2 transition-colors ${
                  isAspected
                    ? 'bg-[var(--accent-blue-soft)] ring-1 ring-inset ring-[var(--accent-blue)]/40'
                    : isLagna
                      ? 'bg-[var(--accent-blue-soft)]/50'
                      : 'bg-[var(--bg-surface)]'
                }`}
              >
                {/* Lagna diagonal double slash */}
                {isLagna && (
                  <svg
                    className="pointer-events-none absolute left-0 top-0 h-5 w-5 text-[var(--accent-blue)]"
                    viewBox="0 0 20 20"
                  >
                    <line x1="0" y1="14" x2="14" y2="0" stroke="currentColor" strokeWidth="1.6" />
                    <line x1="0" y1="20" x2="20" y2="0" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                )}

                {/* Top right house number */}
                <div className="flex justify-end">
                  <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">{house}</span>
                </div>

                {/* Grahas */}
                <div className="my-auto flex flex-wrap gap-x-1.5 gap-y-0.5">
                  {grahas.map((gid) => {
                    const g = GRAHAS[gid];
                    const pl = placementMap.get(gid);
                    const deg = pl ? String(Math.floor(pl.degInSign)).padStart(2, '0') : '';
                    const isSelected = selectedGraha === gid;
                    return (
                      <button
                        key={gid}
                        type="button"
                        onClick={(e) => handleGrahaClick(e, gid)}
                        className={`inline-flex items-baseline gap-0.5 rounded px-0.5 font-semibold transition-transform hover:scale-105 ${
                          compact ? 'text-[11px]' : 'text-xs sm:text-sm'
                        } ${isSelected ? 'ring-1 ring-[var(--accent-blue)] bg-[var(--accent-blue-soft)]' : ''}`}
                        style={{ color: g.color }}
                        title={`${g.ta} (${g.en}) ${pl ? pl.degFormatted : ''}`}
                      >
                        <span>{lang === 'ta' ? g.taShort : g.id}</span>
                        {!compact && deg && (
                          <span className="font-mono-tabular text-[10px] font-normal text-[var(--text-muted)]">
                            {deg}
                          </span>
                        )}
                        {pl?.retrograde && gid !== 'Ra' && gid !== 'Ke' && (
                          <span className="text-[9px] text-rose-600">℞</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Bottom right Rasi code */}
                <div className="flex justify-end">
                  <span className="font-mono-tabular text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                    {lang === 'ta' ? rasi.ta.slice(0, 4) : rasi.code}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Center 2x2 info box */}
          <div className="col-start-2 col-end-4 row-start-2 row-end-4 flex flex-col items-center justify-center border border-[var(--border-warm)]/70 bg-[var(--bg-subtle)]/40 p-2 text-center">
            {centerTitle && (
              <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] line-clamp-1">
                {centerTitle}
              </p>
            )}
            {centerSub && (
              <p className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-1">{centerSub}</p>
            )}
            {centerMeta && (
              <p className="mt-1 font-mono-tabular text-[10px] text-[var(--text-muted)] line-clamp-1">
                {centerMeta}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* North Indian Diamond Chart */
        <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[var(--border-warm)] bg-[var(--bg-surface)]">
          <svg viewBox="0 0 400 400" className="h-full w-full">
            {/* Outer square */}
            <rect x="2" y="2" width="396" height="396" fill="none" stroke="var(--border-warm)" strokeWidth="1.5" />
            {/* Diagonals */}
            <line x1="2" y1="2" x2="398" y2="398" stroke="var(--border-warm)" strokeWidth="1.5" />
            <line x1="398" y1="2" x2="2" y2="398" stroke="var(--border-warm)" strokeWidth="1.5" />
            {/* Inner Diamond */}
            <polygon
              points="200,2 398,200 200,398 2,200"
              fill="none"
              stroke="var(--border-warm)"
              strokeWidth="1.5"
            />

            {Array.from({ length: 12 }, (_, idx) => {
              const house = idx + 1;
              const sign = (lagnaSign + idx) % 12;
              const center = NORTH_HOUSE_CENTERS[house];
              const grahas = bySign[sign] || [];
              const isAspected = aspectedHouses.has(house);

              return (
                <g key={house}>
                  {isAspected && (
                    <circle
                      cx={center.x}
                      cy={center.y}
                      r="26"
                      fill="var(--accent-blue)"
                      fillOpacity="0.12"
                    />
                  )}
                  <text
                    x={center.x}
                    y={center.y - 16}
                    textAnchor="middle"
                    className="fill-[var(--text-muted)] font-mono-tabular text-[10px]"
                  >
                    {sign + 1}
                  </text>
                  <text
                    x={center.x}
                    y={center.y + 4}
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] text-[12px] font-semibold"
                  >
                    {grahas
                      .map((gid) => (lang === 'ta' ? GRAHAS[gid].taShort : gid))
                      .join(' ')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {selectedPlacement && (
        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[var(--accent-blue-soft)] px-3 py-1.5 text-xs text-[var(--accent-blue)]">
          <span>
            <strong>{lang === 'ta' ? selectedPlacement.ta : selectedPlacement.en}</strong>{' '}
            {t('பார்வை (Drishti) → வீடுகள்:', 'drishti → houses')}{' '}
            <span className="font-mono-tabular font-semibold">
              {selectedPlacement.drishtiHouses.join(', ')}
            </span>
          </span>
          <span className="text-[11px] opacity-80">{t('நீக்க தட்டவும்', 'Tap chart to clear')}</span>
        </div>
      )}
    </div>
  );
}
