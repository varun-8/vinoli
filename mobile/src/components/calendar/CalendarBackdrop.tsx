import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useVinnoliAppearance } from '../../context/AppContext';

const STARS = Array.from({ length: 40 }, (_, i) => {
  const h = (n: number) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: h(i * 3 + 1) * 360, y: h(i * 3 + 2) * 330, r: 0.6 + h(i * 3 + 3) * 1.4, o: 0.25 + h(i * 7 + 5) * 0.6 };
});

/** Soft sky behind the calendar: a tinted wash, a glowing moon, faint mandala rings and a scatter of stars. Theme-aware. */
export function CalendarBackdrop() {
  const { theme, dark } = useVinnoliAppearance();
  const tint = theme.gradientHero[0];
  const ink = dark ? '#FFFFFF' : theme.accentBlue;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Svg width="100%" height="100%" viewBox="0 0 360 400" preserveAspectRatio="xMidYMin slice">
        <Defs>
          <SvgGradient id="calWash" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={tint} stopOpacity={dark ? 0.5 : 0.3} />
            <Stop offset="0.6" stopColor={tint} stopOpacity={dark ? 0.16 : 0.08} />
            <Stop offset="1" stopColor={tint} stopOpacity={0} />
          </SvgGradient>
          <RadialGradient id="calMoonHalo" cx="50%" cy="50%" r="50%">
            <Stop offset="0.25" stopColor={dark ? '#FFE9A8' : '#FFB84D'} stopOpacity={dark ? 0.4 : 0.35} />
            <Stop offset="1" stopColor={dark ? '#FFE9A8' : '#FFB84D'} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path d="M0 0H360V400H0Z" fill="url(#calWash)" />
        {[150, 112, 76].map((r, i) => (
          <Circle key={r} cx={300} cy={70} r={r} fill="none" stroke={ink} strokeOpacity={dark ? 0.1 - i * 0.02 : 0.12 - i * 0.025} strokeWidth={1} strokeDasharray={i === 1 ? '3 5' : undefined} />
        ))}
        {STARS.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={ink} fillOpacity={dark ? s.o : s.o * 0.35} />
        ))}
        <Circle cx={300} cy={70} r={92} fill="url(#calMoonHalo)" />
        <Path d="M300 40 A30 30 0 1 0 300 100 A12 30 0 0 1 300 40 Z" fill={dark ? '#FFF3CF' : '#FFC857'} fillOpacity={0.95} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
});
