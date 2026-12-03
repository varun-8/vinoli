import React, { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import type { PlanetId } from '../../vedic/constants';

export interface Palette {
  bg: [string, string, string];
  orb: [string, string, string];
  glow: string;
  /** accent for progress bars and highlights */
  accent: string;
}

export const PALETTE: Record<PlanetId, Palette> = {
  Su: { bg: ['#2A0F05', '#5A2A08', '#1E0B03'], orb: ['#FFE29A', '#F59E0B', '#92400E'], glow: '#FFC857', accent: '#FFD36E' },
  Mo: { bg: ['#0A1230', '#17284F', '#0A1128'], orb: ['#F4F7FF', '#B9C6E8', '#5C6B95'], glow: '#BBD0FF', accent: '#CFE0FF' },
  Ma: { bg: ['#240808', '#4A1010', '#190606'], orb: ['#FFB4A0', '#E5483A', '#7A1D14'], glow: '#FF7A66', accent: '#FFA08F' },
  Me: { bg: ['#06201A', '#0E3B30', '#05170F'], orb: ['#B9F5D8', '#34C38F', '#136B4E'], glow: '#5EEAB0', accent: '#8BF0C6' },
  Ju: { bg: ['#241A05', '#4A3608', '#1A1203'], orb: ['#FFF0B0', '#F2B84B', '#8A5A10'], glow: '#FFD36E', accent: '#FFE08A' },
  Ve: { bg: ['#240C20', '#4A1840', '#190714'], orb: ['#FFE1F4', '#F0A6D8', '#8C3A78'], glow: '#F9A8D4', accent: '#FBC4E6' },
  Sa: { bg: ['#080618', '#14103A', '#0B0822'], orb: ['#E8CFA0', '#B38B52', '#4B3519'], glow: '#E8CFA0', accent: '#FFE9A8' },
  Ra: { bg: ['#05040B', '#1A0F30', '#08060F'], orb: ['#0A0814', '#05040A', '#000000'], glow: '#8B5CF6', accent: '#C4B5FD' },
  Ke: { bg: ['#070B0D', '#16262A', '#060A0B'], orb: ['#0B1012', '#06090A', '#000000'], glow: '#5EEAD4', accent: '#99F6E4' },
};

/** Deep-space backdrop themed by a planet: Saturn rings, Rahu/Ketu eclipse, otherwise a glowing orb. */
export function PlanetBackdrop({ id }: { id: PlanetId }) {
  const { width, height } = useWindowDimensions();
  const pal = PALETTE[id];
  const stars = useMemo(() => {
    const h = (n: number) => {
      const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    return Array.from({ length: 70 }, (_, i) => ({ x: h(i * 3 + 1), y: h(i * 3 + 2), r: 0.5 + h(i * 3 + 3) * 1.3, o: 0.2 + h(i * 7 + 5) * 0.6 }));
  }, []);
  const cx = width - 44;
  const cy = 150;
  const eclipse = id === 'Ra' || id === 'Ke';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={pal.bg} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="orb" cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor={pal.orb[0]} />
            <Stop offset="0.55" stopColor={pal.orb[1]} />
            <Stop offset="1" stopColor={pal.orb[2]} />
          </RadialGradient>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0.45" stopColor={pal.glow} stopOpacity={eclipse ? 0.55 : 0.28} />
            <Stop offset="1" stopColor={pal.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x * width} cy={s.y * height} r={s.r} fill="#FFFFFF" fillOpacity={s.o} />
        ))}

        {id === 'Sa' ? (
          <>
            <G opacity={0.55} rotation={-20} origin={`${cx}, ${cy}`}>
              <Ellipse cx={cx} cy={cy} rx={150} ry={34} stroke="#E8CFA0" strokeWidth={2.2} fill="none" />
              <Ellipse cx={cx} cy={cy} rx={125} ry={27} stroke="#E8CFA0" strokeOpacity={0.5} strokeWidth={5} fill="none" />
              <Ellipse cx={cx} cy={cy} rx={170} ry={39} stroke="#E8CFA0" strokeOpacity={0.3} strokeWidth={1} fill="none" />
            </G>
            <Circle cx={cx} cy={cy} r={62} fill="url(#orb)" fillOpacity={0.95} />
            <Circle cx={cx} cy={cy} r={62} fill="none" stroke="rgba(255,233,168,0.25)" strokeWidth={1} />
          </>
        ) : eclipse ? (
          <>
            {/* corona around a dark disc */}
            <Circle cx={cx} cy={cy} r={130} fill="url(#halo)" />
            <Circle cx={cx} cy={cy} r={76} fill="none" stroke={pal.glow} strokeOpacity={0.55} strokeWidth={1.4} />
            <Circle cx={cx} cy={cy} r={92} fill="none" stroke={pal.glow} strokeOpacity={0.25} strokeWidth={1} strokeDasharray="3 7" />
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i * 15 * Math.PI) / 180;
              const r1 = 70;
              const r2 = 70 + (i % 2 ? 14 : 26);
              return <Line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + r2 * Math.cos(a)} y2={cy + r2 * Math.sin(a)} stroke={pal.glow} strokeOpacity={0.35} strokeWidth={1.4} strokeLinecap="round" />;
            })}
            <Circle cx={cx} cy={cy} r={64} fill="url(#orb)" />
            {/* diamond-ring glint on the edge */}
            <Path d={`M ${cx - 46} ${cy - 44} A 64 64 0 0 1 ${cx + 6} ${cy - 64}`} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={2.4} strokeLinecap="round" fill="none" />
            {id === 'Ke' ? <Path d={`M ${cx - 70} ${cy + 60} Q ${cx - 150} ${cy + 110} ${cx - 230} ${cy + 130}`} stroke={pal.glow} strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" fill="none" /> : null}
          </>
        ) : (
          <>
            <Circle cx={cx} cy={cy} r={120} fill="url(#halo)" />
            <Circle cx={cx} cy={cy} r={62} fill="url(#orb)" />
            <Circle cx={cx} cy={cy} r={78} fill="none" stroke={pal.glow} strokeOpacity={0.3} strokeWidth={1} />
            <Circle cx={cx} cy={cy} r={96} fill="none" stroke={pal.glow} strokeOpacity={0.15} strokeWidth={1} strokeDasharray="2 6" />
          </>
        )}
      </Svg>
    </View>
  );
}
