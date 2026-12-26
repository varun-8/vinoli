import React from 'react';
import { useRouter, Href } from 'expo-router';
import { useVinnoliAppearance } from '../../context/AppContext';
import { Segmented } from '../ui';

/** Clubs the month calendar and the daily almanac under one navigation slot. */
export function CalendarSwitch({ current }: { current: 'calendar' | 'almanac' }) {
  const { t } = useVinnoliAppearance();
  const router = useRouter();
  return (
    <Segmented<'calendar' | 'almanac'>
      value={current}
      onChange={(id) => {
        if (id !== current) router.navigate((id === 'calendar' ? '/(tabs)/calendar' : '/(tabs)/panchangam') as Href);
      }}
      options={[
        { id: 'calendar', label: t('நாட்காட்டி', 'Calendar') },
        { id: 'almanac', label: t('பஞ்சாங்கம்', 'Almanac') },
      ]}
    />
  );
}
