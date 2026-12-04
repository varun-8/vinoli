import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { VratamType } from './meta';

export type CalIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * Icons for the Tamil calendar, picked from Material Community Icons to suit each observance:
 * Murugan's vel for Sashti, the elephant for Ganesha's Chaturthi, a Hindu temple for Shiva's Pradosham,
 * a lotus-like bloom for Ekadasi, full / new moon for Pournami / Amavasai, a lit lamp for festivals.
 */
export const VRATAM_ICON: Record<VratamType, CalIconName> = {
  purnima: 'moon-full',
  amavasya: 'moon-new',
  ekadashi: 'flower',
  pradosham: 'temple-hindu',
  shashthi: 'spear',
  chaturthi: 'elephant',
};

export const ICON = {
  festival: 'candle' as CalIconName,
  monthStart: 'weather-sunny' as CalIconName,
  chandrashtamam: 'moon-waning-crescent' as CalIconName,
  panchangam: 'om' as CalIconName,
  tamil: 'flower' as CalIconName,
  sunMoon: 'weather-sunset' as CalIconName,
  avoid: 'alert-octagon' as CalIconName,
  good: 'star-four-points' as CalIconName,
  tara: 'star-circle' as CalIconName,
  muhurtham: 'ring' as CalIconName,
  events: 'candle' as CalIconName,
};

export function CalIcon({ name, size = 16, color }: { name: CalIconName; size?: number; color: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}
