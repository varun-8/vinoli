import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';
import type { PlanetId } from '../../vedic/constants';
import { PALETTE } from '../notes/PlanetBackdrop';

const STARS = Array.from({ length: 46 }, (_, i) => {
  const h = (n: number) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: h(i * 3 + 1) * 340, y: h(i * 3 + 2) * 300, r: 0.5 + h(i * 3 + 3) * 1.2, o: 0.2 + h(i * 7 + 5) * 0.55 };
});

let skyDark = true;
/** Called by the app context whenever the theme flips so sky cards follow it. */
export const setSkyDark = (d: boolean) => {
  skyDark = d;
};

const mix = (hex: string, into: string, k: number) => {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(into.slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/**
 * Gradient colours of a planet-themed sky card. In dark mode the hues are sunk into the app's
 * midnight canvas so the card sits calmly on the page instead of glowing against it.
 */
export const skyColors = (planet: PlanetId = 'Sa'): [string, string, string] => {
  const bg = PALETTE[planet].bg;
  return skyDark ? [mix(bg[0], '#0E1118', 0.35), mix(bg[1], '#0E1118', 0.5), mix(bg[2], '#0E1118', 0.35)] : bg;
};

/** Planet-themed night sky for a card: scattered stars and a glowing planet (ringed for Saturn) peeking from a corner. */
export function SkyCardBackground({ planet = 'Sa', side = 'right' }: { planet?: PlanetId; side?: 'left' | 'right' }) {
  const pal = PALETTE[planet];
  const cx = side === 'right' ? 318 : 22;
  const ringed = planet === 'Sa';
  const dark = planet === 'Ra' || planet === 'Ke';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 340 300" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="skyOrb" cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor={pal.orb[0]} />
            <Stop offset="0.55" stopColor={pal.orb[1]} />
            <Stop offset="1" stopColor={pal.orb[2]} />
          </RadialGradient>
          <RadialGradient id="skyHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0.4" stopColor={pal.glow} stopOpacity={dark ? 0.5 : 0.3} />
            <Stop offset="1" stopColor={pal.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {STARS.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" fillOpacity={s.o} />
        ))}
        {!ringed ? <Circle cx={cx} cy={46} r={96} fill="url(#skyHalo)" /> : null}
        {ringed ? (
          <G opacity={0.5} rotation={-20} origin={`${cx}, 46`}>
            <Ellipse cx={cx} cy={46} rx={104} ry={24} stroke={pal.glow} strokeWidth={1.8} fill="none" />
            <Ellipse cx={cx} cy={46} rx={86} ry={19} stroke={pal.glow} strokeOpacity={0.5} strokeWidth={4} fill="none" />
          </G>
        ) : null}
        <Circle cx={cx} cy={46} r={42} fill="url(#skyOrb)" fillOpacity={skyDark ? 0.72 : 0.9} />
        <Circle cx={cx} cy={46} r={42} fill="none" stroke={pal.glow} strokeOpacity={0.3} strokeWidth={1} />
      </Svg>
    </View>
  );
}
