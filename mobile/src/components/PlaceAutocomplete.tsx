import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { MapPin, X } from 'lucide-react-native';
import { useVinnoliAppearance } from '../context/AppContext';
import { fetchWithTimeout } from '../services/http';
import { fmtCoord } from '../utils/coords';
import { POPULAR_CITIES } from '../vedic/constants';

export interface PlaceOption {
  label: string;
  lat: number;
  lng: number;
  timezone: string;
}

interface Props {
  label: string;
  value: PlaceOption | null;
  onSelect: (place: PlaceOption | null) => void;
  placeholder?: string;
  onFocusInput?: () => void;
  large?: boolean;
}

export function PlaceAutocomplete({ label, value, onSelect, placeholder, onFocusInput, large }: Props) {
  const { theme, t } = useVinnoliAppearance();
  const [query, setQuery] = useState(value?.label || '');
  const [results, setResults] = useState<PlaceOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Leaving the screen cancels the pending search and any request still in flight.
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    },
    []
  );

  useEffect(() => {
    if (value?.label && value.label !== query && !open) {
      setQuery(value.label);
    }
  }, [value, open, query]);

  const handleType = (text: string) => {
    setQuery(text);
    onSelect(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();

    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    setOpen(true);
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const ctl = new AbortController();
      abortRef.current = ctl;
      try {
        const res = await fetchWithTimeout(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`,
          { signal: ctl.signal },
          8000
        );
        if (ctl.signal.aborted) return; // a newer keystroke replaced this search
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.results)) {
            setResults(
              data.results.map(
                (item: {
                  name: string;
                  admin1?: string;
                  country?: string;
                  latitude: number;
                  longitude: number;
                  timezone?: string;
                }) => ({
                  label: [item.name, item.admin1, item.country].filter(Boolean).join(', '),
                  lat: Number(item.latitude.toFixed(4)),
                  lng: Number(item.longitude.toFixed(4)),
                  timezone: item.timezone || 'Asia/Kolkata',
                })
              )
            );
            setLoading(false);
            return;
          }
        }
      } catch {
        if (ctl.signal.aborted && abortRef.current !== ctl) return; // superseded or unmounted
        // Fallback to strict local match only on the typed query
      }
      const strictLocal = POPULAR_CITIES.filter((c) =>
        c.label.toLowerCase().includes(trimmed.toLowerCase())
      ).slice(0, 6);
      setResults(strictLocal);
      setLoading(false);
    }, 250);
  };

  return (
    <View style={styles.container}>
      {label ? <Text style={[styles.label, large && { fontSize: 13 }, { color: theme.textMuted }]}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          large && styles.inputBoxL,
          {
            backgroundColor: theme.bgSubtle,
            borderColor: value ? theme.accentBlue : theme.border,
          },
        ]}
      >
        <MapPin size={large ? 19 : 15} color={value ? theme.accentBlue : theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={handleType}
          onFocus={() => {
            onFocusInput?.();
            if (query.trim().length >= 2 && results.length > 0) setOpen(true);
          }}
          placeholder={placeholder || t('நகரம் / ஊர் தட்டச்சு செய்யவும்...', 'Type city or town...')}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, large && { fontSize: 16, fontWeight: '700' }, { color: theme.textPrimary }]}
        />
        {loading ? (
          <ActivityIndicator size="small" color={theme.accentBlue} />
        ) : query.length > 0 ? (
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('அழி', 'Clear')}
            onPress={() => {
              setQuery('');
              setResults([]);
              setOpen(false);
              onSelect(null);
            }}
          >
            <X size={large ? 18 : 15} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {value && (
        <Text style={[styles.coordHint, { color: theme.accentBlue }]}>
          ✓ {fmtCoord(value.lat, value.lng)} · {value.timezone}
        </Text>
      )}

      {open && (
        <View style={[styles.dropdown, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          {results.length === 0 && !loading ? (
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('பொருந்தும் ஊர் இல்லை', 'No matching place found')}
            </Text>
          ) : (
            results.map((item) => (
              <Pressable
                key={`${item.label}-${item.lat}-${item.lng}`}
                onPress={() => {
                  setQuery(item.label);
                  onSelect(item);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.dropRow,
                  {
                    borderBottomColor: theme.border,
                    backgroundColor: pressed ? theme.accentBlueSoft : 'transparent',
                  },
                ]}
              >
                <MapPin size={13} color={theme.accentBlue} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={[styles.dropSub, { color: theme.textMuted }]}>
                    {item.lat.toFixed(2)}°, {item.lng.toFixed(2)}° · {item.timezone}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 5, zIndex: 20 },
  label: { fontSize: 11, fontWeight: '700' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputBoxL: { minHeight: 56, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  input: { flex: 1, fontSize: 13, fontWeight: '600', paddingVertical: 0 },
  coordHint: { fontSize: 11, fontWeight: '600' },
  dropdown: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 2,
    elevation: 6,
  },
  dropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  dropTitle: { fontSize: 13, fontWeight: '600' },
  dropSub: { fontSize: 10, marginTop: 1 },
  emptyText: { fontSize: 12, padding: 12, textAlign: 'center' },
});
