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
}

export function LocationAutocomplete({ value, onChange }: Props) {
  const { t } = useApp();
  const [query, setQuery] = useState(value.label);
  const [results, setResults] = useState<LocationOption[]>([]);
  const [open, setOpen] = useState(false);

  // Follow the selected place when the parent changes it (adjusting state during render, not in an effect).
  const [shownLabel, setShownLabel] = useState(value.label);
  if (shownLabel !== value.label) {
    setShownLabel(value.label);
    setQuery(value.label);
  }

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/locations?q=${encodeURIComponent(query)}&limit=6`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
        }
      } catch {
        // Ignore network errors
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={t('நகரம் அல்லது ஊர்...', 'City or village...')}
          className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-blue)]"
        />
      </div>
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
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-subtle)]"
            >
              <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
              <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                {item.lat.toFixed(2)}°, {item.lng.toFixed(2)}°
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
