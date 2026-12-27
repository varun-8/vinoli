import React from 'react';
import { CalendarDays, Clock3, Flag, Flower2, Heart, Leaf, Moon, MoonStar, Sparkles, Sun, Sunrise, TriangleAlert } from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import type { VratamType } from './meta';

export type CalIconName = 'full' | 'new' | 'observance' | 'festival' | 'holiday' | 'month' | 'moon' | 'day' | 'sunrise' | 'caution' | 'time' | 'star' | 'muhurtham';

export const VRATAM_ICON: Record<VratamType, CalIconName> = {
  purnima: 'full',
  amavasya: 'new',
  ekadashi: 'observance',
  pradosham: 'observance',
  shashthi: 'observance',
  chaturthi: 'observance',
};

const ICONS = {
  observance: Leaf,
  muhurtham: Heart,
  festival: Flower2,
  holiday: Flag,
  month: Sun,
  moon: Moon,
  day: CalendarDays,
  sunrise: Sunrise,
  caution: TriangleAlert,
  time: Clock3,
  star: MoonStar,
} as const;

/** All glyphs use the same 24 px canvas and a rounded, consistent 1.8 px stroke. */
export const CalIcon = React.memo(function CalIcon({ name, size = 16, color }: { name: CalIconName; size?: number; color: string }) {
  if (name === 'full' || name === 'new') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={8.8} stroke={color} strokeWidth={1.7} fill={name === 'full' ? color : 'none'} />
        {name === 'full' ? (
          <Circle cx={9} cy={9.4} r={1.5} fill="#18152B" opacity={0.32} />
        ) : (
          <Circle cx={12} cy={12} r={5} fill={color} opacity={0.25} />
        )}
      </Svg>
    );
  }
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} color={color} strokeWidth={1.8} />;
});
