import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { Text } from '../AppText';
import { RASIS } from '../../vedic/constants';
import type { FullChartResult } from '../../vedic/chart';
import { useVinnoli } from '../../context/AppContext';

const SIZE = 292;
const C = SIZE / 2;
const R_OUT = 138;
const R_SIGN = 120;
const R_IN = 102;

// Lagna sits at 9 o'clock and the zodiac runs anticlockwise, like a classical sky chart.
const phi = (lon: number, lagnaLon: number) => 270 - (lon - lagnaLon);
const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

/** The sky at the moment of birth: signs on a ring, every planet at its true degree, Lagna marked on the left. */
export function BirthSkyWheel({ chart }: { chart: FullChartResult }) {
  const { lang, t } = useVinnoli();
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 90000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const lagnaLon = chart.lagna.longitude;

  const dots = useMemo(() => {
    const list = chart.placements
      .filter((p) => p.id !== 'La')
      .map((p) => ({ p, deg: phi(p.longitude, lagnaLon) }))
      .sort((a, b) => ((a.deg % 360) + 360) % 360 - (((b.deg % 360) + 360) % 360));
    // nudge close neighbours onto different radii so they stay readable
    const out: { p: (typeof list)[number]['p']; pos: { x: number; y: number }; edge: { x: number; y: number }; tier: number; d: number }[] = [];
    for (const { p, deg } of list) {
      const d = ((deg % 360) + 360) % 360;
      const prev = out[out.length - 1];
      const tier = prev && d - prev.d < 13 ? (prev.tier + 1) % 3 : 0;
      out.push({ p, pos: pt([82, 62, 42][tier], deg), edge: pt(R_IN, deg), tier, d });
    }
    return out;
  }, [chart.placements, lagnaLon]);

  const asc = pt(R_OUT, 270);
  const lagnaRasi = RASIS[chart.ascendant.index];
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const line = 'rgba(255,255,255,0.35)';

  return (
    <View style={styles.wrap}>
      {/* decorative slow-turning halo */}
      <Animated.View pointerEvents="none" style={[styles.halo, { transform: [{ rotate: rot }] }]}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={C} cy={C} r={R_OUT + 4} stroke="rgba(255,255,255,0.28)" strokeWidth={1.2} strokeDasharray="2 9" fill="none" />
        </Svg>
      </Animated.View>

      <Svg width={SIZE} height={SIZE}>
        <Circle cx={C} cy={C} r={R_OUT} stroke={line} strokeWidth={1.4} fill="rgba(255,255,255,0.06)" />
        <Circle cx={C} cy={C} r={R_IN} stroke={line} strokeWidth={1} fill="none" />
        <Circle cx={C} cy={C} r={62} stroke="rgba(255,255,255,0.14)" strokeWidth={1} strokeDasharray="3 5" fill="none" />
        <Circle cx={C} cy={C} r={32} stroke="rgba(255,233,168,0.55)" strokeWidth={1.2} fill="rgba(0,0,0,0.25)" />

        {/* sign segments, boundaries + symbols */}
        {Array.from({ length: 12 }, (_, i) => {
          const edge = 270 - (i * 30 - lagnaLon);
          const mid = edge - 15;
          const o1 = pt(R_OUT, edge);
          const o2 = pt(R_OUT, edge - 30);
          const i1 = pt(R_IN, edge);
          const i2 = pt(R_IN, edge - 30);
          const seg = `M ${o1.x} ${o1.y} A ${R_OUT} ${R_OUT} 0 0 0 ${o2.x} ${o2.y} L ${i2.x} ${i2.y} A ${R_IN} ${R_IN} 0 0 1 ${i1.x} ${i1.y} Z`;
          const a = pt(R_IN, edge);
          const b = pt(R_OUT, edge);
          const sym = pt(R_SIGN - 1, mid);
          const isLagna = i === chart.ascendant.index;
          return (
            <G key={i}>
              <Path d={seg} fill={isLagna ? 'rgba(255,233,168,0.26)' : i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.02)'} />
              <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={line} strokeWidth={1} />
              <SvgText x={sym.x} y={sym.y + 5} textAnchor="middle" fontSize={isLagna ? 16 : 13} fontWeight="700" fill={isLagna ? '#FFE9A8' : 'rgba(255,255,255,0.75)'}>
                {RASIS[i].symbol}
              </SvgText>
            </G>
          );
        })}

        {/* planet links + dots */}
        {dots.map(({ p, pos, edge }) => (
          <Line key={`l-${p.id}`} x1={edge.x} y1={edge.y} x2={pos.x} y2={pos.y} stroke="rgba(255,255,255,0.18)" strokeWidth={1} />
        ))}
        {dots.map(({ p, pos }) => (
          <G key={p.id}>
            <Circle cx={pos.x} cy={pos.y} r={16} fill={p.color} fillOpacity={0.22} />
            <Circle cx={pos.x} cy={pos.y} r={11.5} fill="#FFFFFF" fillOpacity={0.94} stroke={p.color} strokeWidth={1.6} />
            <SvgText x={pos.x} y={pos.y + 3.6} textAnchor="middle" fontSize={lang === 'ta' ? 10 : 9} fontWeight="800" fill={p.color}>
              {lang === 'ta' ? p.taShort : p.id}
            </SvgText>
          </G>
        ))}

        {/* Lagna marker */}
        <Path d={`M ${asc.x - 4} ${asc.y} L ${asc.x - 16} ${asc.y - 8} L ${asc.x - 16} ${asc.y + 8} Z`} fill="#FFE9A8" />
      </Svg>

      <View style={styles.center} pointerEvents="none">
        <Text style={styles.centerSym}>{lagnaRasi.symbol}</Text>
        <Text style={styles.centerLbl} numberOfLines={1}>
          {t('லக்னம்', 'Lagna')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: SIZE, height: SIZE },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  centerSym: { color: '#FFE9A8', fontSize: 26, fontWeight: '800', lineHeight: 30 },
  centerLbl: { color: 'rgba(255,255,255,0.8)', fontSize: 9.5, fontWeight: '800', letterSpacing: 0.6 },
});
