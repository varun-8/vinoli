import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { DIRS } from './directions';

const V = 320;
const C = V / 2;

const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

interface Props {
  size: number;
  heading: number;
  /** sun azimuth in degrees (marker on the ring), if known */
  sun?: number | null;
  /** moon azimuth + whether it is waxing, if above the horizon */
  moon?: { az: number; waxing: boolean } | null;
  /** locked bearing in degrees (flag on the ring), if set */
  lock?: number | null;
  tamil: boolean;
}

const needle = (tip: number, half: number) => ({
  nl: `M ${C} ${C - tip} L ${C - half} ${C} L ${C} ${C} Z`,
  nr: `M ${C} ${C - tip} L ${C + half} ${C} L ${C} ${C} Z`,
  sl: `M ${C} ${C + tip} L ${C - half} ${C} L ${C} ${C} Z`,
  sr: `M ${C} ${C + tip} L ${C + half} ${C} L ${C} ${C} Z`,
});

/** A realistic Tamil direction compass: machined steel body, glass dome and a turning dial with a 3D needle. */
export function TamilCompass({ size, heading, sun = null, moon = null, lock = null, tamil }: Props) {
  const turn = useRef(new Animated.Value(0)).current;
  const acc = useRef(0);
  const last = useRef(0);
  useEffect(() => {
    const delta = ((heading - last.current + 540) % 360) - 180;
    last.current = heading;
    acc.current += delta;
    Animated.timing(turn, { toValue: acc.current, duration: 180, useNativeDriver: true }).start();
  }, [heading, turn]);
  const rotate = turn.interpolate({ inputRange: [-1e5, 1e5], outputRange: ['1e5deg', '-1e5deg'] });

  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const nd = needle(86, 12);
  const ox = `${C}, ${C}`;

  return (
    <View style={{ width: size, height: size }}>
      {/* cast shadow under the instrument */}
      <View style={[styles.shadow, { width: size * 0.94, height: size * 0.94, borderRadius: size }]} />

      <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${V} ${V}`}>
          <Defs>
            <LinearGradient id="steel" x1="0.1" y1="0" x2="0.9" y2="1">
              <Stop offset="0" stopColor="#F7F9FC" />
              <Stop offset="0.3" stopColor="#AEB6C6" />
              <Stop offset="0.55" stopColor="#E9EDF4" />
              <Stop offset="0.8" stopColor="#7B8397" />
              <Stop offset="1" stopColor="#3C4254" />
            </LinearGradient>
            <LinearGradient id="chamfer" x1="0.9" y1="1" x2="0.1" y2="0">
              <Stop offset="0" stopColor="#E8ECF3" />
              <Stop offset="0.5" stopColor="#7E869A" />
              <Stop offset="1" stopColor="#2C3140" />
            </LinearGradient>
            <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFEFB8" />
              <Stop offset="0.5" stopColor="#C9972F" />
              <Stop offset="1" stopColor="#7A5818" />
            </LinearGradient>
            <RadialGradient id="face" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#2B3B7A" />
              <Stop offset="0.65" stopColor="#16214F" />
              <Stop offset="1" stopColor="#0A1130" />
            </RadialGradient>
            <LinearGradient id="red" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FF8A80" />
              <Stop offset="1" stopColor="#D32F2F" />
            </LinearGradient>
            <RadialGradient id="cap" cx="35%" cy="30%" r="75%">
              <Stop offset="0" stopColor="#FFF6D6" />
              <Stop offset="0.45" stopColor="#D9A93A" />
              <Stop offset="1" stopColor="#6E4E12" />
            </RadialGradient>
          </Defs>

          {/* machined body */}
          <Circle cx={C} cy={C} r={152} fill="url(#steel)" />
          <Circle cx={C} cy={C} r={146} fill="url(#chamfer)" />
          <Circle cx={C} cy={C} r={142} fill="#080C1E" />
          <Circle cx={C} cy={C} r={140} fill="none" stroke="url(#gold)" strokeWidth={2.2} />
          <Circle cx={C} cy={C} r={138} fill="url(#face)" />
          {/* engraved degree band */}
          <Circle cx={C} cy={C} r={127} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth={22} />
          <Circle cx={C} cy={C} r={116} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
          <Circle cx={C} cy={C} r={74} fill="none" stroke="rgba(255,233,168,0.2)" strokeWidth={1} strokeDasharray="2 5" />

          {/* ticks */}
          {ticks.map((d) => {
            const big = d % 45 === 0;
            const mid = d % 15 === 0;
            const a = pt(135, d);
            const b = pt(135 - (big ? 14 : mid ? 9 : 5), d);
            return (
              <Line
                key={d}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={big ? '#FFE9A8' : mid ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.32)'}
                strokeWidth={big ? 2.4 : 1.1}
                strokeLinecap="round"
              />
            );
          })}

          {/* degree numbers */}
          {[30, 60, 120, 150, 210, 240, 300, 330].map((d) => (
            <G key={d} rotation={d} origin={ox}>
              <SvgText x={C} y={C - 112} textAnchor="middle" fontSize={9.5} fontWeight="700" fill="rgba(255,255,255,0.5)">
                {d}
              </SvgText>
            </G>
          ))}

          {/* faint rose rays behind the needle */}
          {DIRS.map((d, i) => {
            const e = pt(i % 2 ? 70 : 84, i * 45);
            return <Line key={`ray-${d.en}`} x1={C} y1={C} x2={e.x} y2={e.y} stroke="rgba(255,233,168,0.22)" strokeWidth={i % 2 ? 1 : 1.6} />;
          })}

          {/* engraved labels */}
          {DIRS.map((dir, i) => {
            const card = i % 2 === 0;
            const label = tamil ? (card ? dir.ta : dir.shortTa) : card ? dir.en : dir.shortEn;
            const fs = card ? (tamil ? 16 : 18) : tamil ? 11 : 11;
            const y = C - (card ? 92 : 94);
            const fill = i === 0 ? '#FF8A80' : card ? '#FFFFFF' : '#FFE9A8';
            return (
              <G key={dir.en} rotation={i * 45} origin={ox}>
                <SvgText x={C + 0.8} y={y + 1} textAnchor="middle" fontSize={fs} fontWeight="800" fill="rgba(0,0,0,0.55)">
                  {label}
                </SvgText>
                <SvgText x={C} y={y} textAnchor="middle" fontSize={fs} fontWeight="800" fill={fill}>
                  {label}
                </SvgText>
              </G>
            );
          })}

          {/* sun marker */}
          {sun !== null ? (
            <G rotation={sun} origin={ox}>
              <Circle cx={C} cy={C - 129} r={11} fill="#FFC857" fillOpacity={0.25} />
              {Array.from({ length: 8 }, (_, i) => {
                const rad = (i * 45 * Math.PI) / 180;
                const sx = Math.sin(rad);
                const cy = -Math.cos(rad);
                return <Line key={i} x1={C + 7.6 * sx} y1={C - 129 + 7.6 * cy} x2={C + 10.4 * sx} y2={C - 129 + 10.4 * cy} stroke="#FFD36E" strokeWidth={1.4} strokeLinecap="round" />;
              })}
              <Circle cx={C} cy={C - 129} r={5.4} fill="#FFD36E" stroke="#FFF3C9" strokeWidth={1} />
            </G>
          ) : null}

          {/* moon marker */}
          {moon ? (
            <G rotation={moon.az} origin={ox}>
              <Circle cx={C} cy={C - 118} r={9.5} fill="#CFE0FF" fillOpacity={0.22} />
              <Circle cx={C} cy={C - 118} r={5.6} fill="#EAF1FF" stroke="#FFFFFF" strokeWidth={0.8} />
              <Circle cx={C + (moon.waxing ? -2.6 : 2.6)} cy={C - 118} r={4.6} fill="#1A2552" />
            </G>
          ) : null}

          {/* locked bearing pin */}
          {lock !== null ? (
            <G rotation={lock} origin={ox}>
              <Line x1={C} y1={C - 112} x2={C} y2={C - 70} stroke="rgba(79,209,197,0.55)" strokeWidth={1.2} strokeDasharray="3 4" />
              <Path d={`M ${C} ${C - 108} L ${C - 6} ${C - 119} L ${C + 6} ${C - 119} Z`} fill="#4FD1C5" />
              <Circle cx={C} cy={C - 128} r={9} fill="#4FD1C5" stroke="#E6FFFB" strokeWidth={1.4} />
              <Circle cx={C} cy={C - 129} r={2.6} fill="#0C1330" />
              <Path d={`M ${C} ${C - 128} L ${C} ${C - 123}`} stroke="#0C1330" strokeWidth={1.8} strokeLinecap="round" />
            </G>
          ) : null}

          {/* 3D needle: shadow, faceted halves, pivot cap */}
          <G rotation={0} origin={ox}>
            <G x={3} y={5} opacity={0.35}>
              <Path d={nd.nl} fill="#000" />
              <Path d={nd.nr} fill="#000" />
              <Path d={nd.sl} fill="#000" />
              <Path d={nd.sr} fill="#000" />
            </G>
            <Path d={nd.nl} fill="#FF8A80" />
            <Path d={nd.nr} fill="#B71C1C" />
            <Path d={nd.sl} fill="#FFFFFF" />
            <Path d={nd.sr} fill="#9AA3BD" />
            <Line x1={C} y1={C - 86} x2={C} y2={C + 86} stroke="rgba(0,0,0,0.25)" strokeWidth={0.8} />
            <Circle cx={C} cy={C} r={11} fill="url(#cap)" stroke="#5E430F" strokeWidth={1} />
            <Circle cx={C} cy={C} r={3.6} fill="#2A1D05" />
          </G>
        </Svg>
      </Animated.View>

      {/* fixed overlays: edge shading, lubber pointer */}
      <Svg width={size} height={size} viewBox={`0 0 ${V} ${V}`} style={styles.fill} pointerEvents="none">
        <Defs>
          <RadialGradient id="vig" cx="50%" cy="50%" r="50%">
            <Stop offset="0.7" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.35} />
          </RadialGradient>
          <LinearGradient id="pgold" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFEFB8" />
            <Stop offset="1" stopColor="#B07F22" />
          </LinearGradient>
        </Defs>
        <Circle cx={C} cy={C} r={138} fill="url(#vig)" />
        {/* pointer */}
        <Path d={`M ${C} 30 L ${C - 11} 4 L ${C + 11} 4 Z`} fill="#4A3410" opacity={0.4} transform="translate(1.5 2.5)" />
        <Path d={`M ${C} 30 L ${C - 11} 4 L ${C + 11} 4 Z`} fill="url(#pgold)" stroke="#7A5818" strokeWidth={1.2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  shadow: {
    position: 'absolute',
    alignSelf: 'center',
    top: 8,
    backgroundColor: '#0B1020',
    shadowColor: '#000',
    shadowOpacity: 0.55,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 18 },
    elevation: 22,
  },
});
