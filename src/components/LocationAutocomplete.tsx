'use client';

import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { useApp } from './I18nProvider';

export interface LocationOption {
  label: string;
  lat: number;
  lng: number;
  timezone: string;
}

interface Props {
  value: LocationOption;
  onChange: (loc: LocationOption) => void;
  inputId?: string;
  onSelectionValidityChange?: (valid: boolean) => void;
}

export function LocationAutocomplete({ value, onChange, inputId, onSelectionValidityChange }: Props) {
  const { t } = useApp();
  const [query, setQuery] = useState(value.label);
  const [results, setResults] = useState<LocationOption[]>([]);
  const [open, setOpen] = useState(false);
  const [searchNotice, setSearchNotice] = useState<'empty' | 'error' | null>(null);

  // Follow the selected place when the parent changes it (adjusting state during render, not in an effect).
  const [shownLabel, setShownLabel] = useState(value.label);
  if (shownLabel !== value.label) {
    setShownLabel(value.label);
    setQuery(value.label);
  }

  useEffect(() => {
    if (!open || query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/locations?q=${encodeURIComponent(query.trim())}&limit=6`, { signal: controller.signal });
        if (!res.ok) throw new Error('Place search failed');
        const data = await res.json() as { results?: LocationOption[] };
        if (controller.signal.aborted) return;
        const matches = data.results ?? [];
        setResults(matches);
        setSearchNotice(matches.length ? null : 'empty');
      } catch {
        if (!controller.signal.aborted) setSearchNotice('error');
      }
    }, 220);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
    >
      <div className="relative flex items-center">
        <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
        <input
          type="text"
          id={inputId}
          value={query}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setResults([]);
            setSearchNotice(null);
            onSelectionValidityChange?.(e.target.value.trim() === value.label);
            setOpen(true);
          }}
          placeholder={t('நகரம் அல்லது ஊர்...', 'City or village...')}
          className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-blue)]"
        />
      </div>
      {open && searchNotice && results.length === 0 && (
        <p role="status" className="mt-2 text-xs text-[var(--text-muted)]">
          {searchNotice === 'error'
            ? t('ஊர் தேடல் கிடைக்கவில்லை. மீண்டும் முயலுங்கள்.', 'Place search is unavailable. Try again.')
            : t('பொருந்தும் ஊர் கிடைக்கவில்லை.', 'No matching places found.')}
        </p>
      )}
      {open && results.length > 0 && (
        <div className="absolute z-30 mt-1.5 max-h-56 w-full overflow-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] p-1 shadow-lg">
          {results.map((item) => (
            <button
              key={`${item.label}-${item.lat}`}
              type="button"
              onClick={() => {
                onChange(item);
                setQuery(item.label);
                setOpen(false);
                onSelectionValidityChange?.(true);
              }}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-subtle)]"
            >
              <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
              <span className="shrink-0 font-mono-tabular text-[10px] text-[var(--text-muted)]">
                {item.lat.toFixed(2)}°, {item.lng.toFixed(2)}°
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
