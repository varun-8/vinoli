import React from 'react';
import { AlertOctagon, HeartHandshake, Moon, Sparkles, Star, Sun, Sunrise } from 'lucide-react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import type { VratamType } from './meta';

export type CalIconName =
  | 'moon-full'
  | 'moon-new'
  | 'flower'
  | 'trishul'
  | 'vel'
  | 'conch'
  | 'ganesha'
  | 'diya'
  | 'weather-sunny'
  | 'moon-waning-crescent'
  | 'om'
  | 'weather-sunset'
  | 'alert-octagon'
  | 'star-four-points'
  | 'star-circle'
  | 'ring'
  | 'circle-medium';

/**
 * Custom crisp vector/Lucide icons for the Tamil calendar:
 * Full / New moon, Lotus (Ekadashi), Temple gopuram (Pradosham), Vel (Sashti),
 * Chaturthi crescent, Diya flame (Festival), Sunburst (Tamil month start).
 */
export const VRATAM_ICON: Record<VratamType, CalIconName> = {
  purnima: 'moon-full',
  amavasya: 'moon-new',
  ekadashi: 'conch',
  pradosham: 'trishul',
  shashthi: 'vel',
  chaturthi: 'ganesha',
};

export const ICON = {
  festival: 'diya' as CalIconName,
  monthStart: 'weather-sunny' as CalIconName,
  chandrashtamam: 'moon-waning-crescent' as CalIconName,
  panchangam: 'om' as CalIconName,
  tamil: 'flower' as CalIconName,
  sunMoon: 'weather-sunset' as CalIconName,
  avoid: 'alert-octagon' as CalIconName,
  good: 'star-four-points' as CalIconName,
  tara: 'star-circle' as CalIconName,
  muhurtham: 'ring' as CalIconName,
  events: 'diya' as CalIconName,
};

export function CalIcon({ name, size = 16, color }: { name: CalIconName; size?: number; color: string }) {
  switch (name) {
    case 'moon-full':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="8.5" fill={color} opacity={0.92} />
          <Circle cx="9.5" cy="9.5" r="2" fill="#FFFFFF" opacity={0.35} />
        </Svg>
      );
    case 'moon-new':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="8" fill={color} opacity={0.22} stroke={color} strokeWidth="2" />
        </Svg>
      );
    case 'flower':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 4C10 7.5 10 11 12 14C14 11 14 7.5 12 4Z" fill={color} />
          <Path d="M6.5 7.5C7 11 9 13.5 12 14.5C11 11.5 9.2 9 6.5 7.5Z" fill={color} opacity={0.82} />
          <Path d="M17.5 7.5C14.8 9 13 11.5 12 14.5C15 13.5 17 11 17.5 7.5Z" fill={color} opacity={0.82} />
          <Path d="M5 14C8 16.5 11 16.5 12 15.5C13 16.5 16 16.5 19 14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </Svg>
      );
    case 'trishul':
      // Shiva's trident (Pradosham)
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2L13.7 6.5H10.3L12 2Z" fill={color} />
          <Path d="M6 3L7.4 6.6H4.6L6 3Z" fill={color} />
          <Path d="M18 3L19.4 6.6H16.6L18 3Z" fill={color} />
          <Path d="M6 6.5V9C6 11.8 8.5 12.8 12 12.8C15.5 12.8 18 11.8 18 9V6.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <Path d="M12 6.5V22" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );
    case 'vel':
      // Murugan's vel (Sashti)
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 1.5C16 5 16.6 10 12 15C7.4 10 8 5 12 1.5Z" fill={color} />
          <Path d="M8 16H16" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <Path d="M12 15V22.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );
    case 'conch':
      // Perumal's shankham (Ekadashi)
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M3.5 15C3.5 9 8 4.5 14 4.5L20 2.5L18.8 8.2C20.6 13.2 16.8 20.5 10.5 20.5C6.4 20.5 3.5 18.4 3.5 15Z" fill={color} />
          <Path d="M7.5 15C7.5 12.4 9.6 10.5 12 10.5C13.8 10.5 15 11.6 15 13C15 14.2 14.2 14.8 13.2 14.8" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      );
    case 'ganesha':
      // Pillaiyar (Sankatahara Chaturthi): crown, ears, trunk
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M8.5 6L12 1.5L15.5 6Z" fill={color} />
          <Path d="M7.5 8C3.5 7.5 2 11.5 3.5 15C5 17 7 16.5 8 15Z" fill={color} opacity={0.85} />
          <Path d="M16.5 8C20.5 7.5 22 11.5 20.5 15C19 17 17 16.5 16 15Z" fill={color} opacity={0.85} />
          <Circle cx="12" cy="11" r="5" fill={color} />
          <Path d="M12 12V18.5C12 21 15.5 21.3 16 19" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <Circle cx="10.2" cy="10" r="0.9" fill="#FFFFFF" opacity={0.85} />
          <Circle cx="13.8" cy="10" r="0.9" fill="#FFFFFF" opacity={0.85} />
        </Svg>
      );
    case 'diya':
      // Agal vilakku (festival)
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2C14.8 5.2 15.4 8.2 12 11.2C8.6 8.2 9.2 5.2 12 2Z" fill={color} />
          <Path d="M3 13.5H21C21 18 17 21 12 21C7 21 3 18 3 13.5Z" fill={color} opacity={0.9} />
        </Svg>
      );
    case 'circle-medium':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="5" fill={color} />
        </Svg>
      );
    case 'weather-sunny':
      return <Sun size={size} color={color} strokeWidth={2.2} />;
    case 'moon-waning-crescent':
      return <Moon size={size} color={color} strokeWidth={2.2} />;
    case 'weather-sunset':
      return <Sunrise size={size} color={color} strokeWidth={2.2} />;
    case 'alert-octagon':
      return <AlertOctagon size={size} color={color} strokeWidth={2.2} />;
    case 'star-four-points':
      return <Sparkles size={size} color={color} strokeWidth={2.2} />;
    case 'star-circle':
      return <Star size={size} color={color} strokeWidth={2.2} />;
    case 'ring':
      return <HeartHandshake size={size} color={color} strokeWidth={2.2} />;
    case 'om':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <SvgText
            x="12"
            y="17.5"
            fontSize="16"
            fontWeight="bold"
            fill={color}
            textAnchor="middle"
          >
            ௐ
          </SvgText>
        </Svg>
      );
    default:
      return <Sparkles size={size} color={color} strokeWidth={2.2} />;
  }
}
