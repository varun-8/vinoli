import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Text } from '../AppText';
import { DIRS } from './directions';

const V = 320;
const C = V / 2;

const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

const kite = (tip: number, base: number, half: number) => ({
  left: `M ${C} ${C - tip} L ${C - half} ${C - base} L ${C} ${C} Z`,
  right: `M ${C} ${C - tip} L ${C + half} ${C - base} L ${C} ${C} Z`,
});

interface Props {
  size: number;
  heading: number;
  /** 0-7 index into DIRS of today's Thisai Soolam */
  shoolam: number;
  tamil: boolean;
}

/** A Tamil direction compass: the dial turns under a fixed gold pointer. */
export function TamilCompass({ size, heading, shoolam, tamil }: Props) {
  const turn = useRef(new Animated.Value(0)).current;
  const acc = useRef(0);
  const last = useRef(0);
  useEffect(() => {
    const delta = ((heading - last.current + 540) % 360) - 180;
    last.current = heading;
    acc.current += delta;
    Animated.timing(turn, { toValue: acc.current, duration: 160, useNativeDriver: true }).start();
  }, [heading, turn]);
  const rotate = turn.interpolate({ inputRange: [-1e5, 1e5], outputRange: ['1e5deg', '-1e5deg'] });

  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const major = kite(92, 16, 10);
  const minor = kite(60, 14, 7);

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${V} ${V}`}>
          <Defs>
            <RadialGradient id="face" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#25346E" />
              <Stop offset="0.7" stopColor="#121C47" />
              <Stop offset="1" stopColor="#0A1130" />
            </RadialGradient>
            <LinearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFE9A8" />
              <Stop offset="0.35" stopColor="#C9972F" />
              <Stop offset="0.65" stopColor="#FFE9A8" />
              <Stop offset="1" stopColor="#8A6420" />
            </LinearGradient>
          </Defs>

          <Circle cx={C} cy={C} r={150} fill="none" stroke="url(#bezel)" strokeWidth={8} />
          <Circle cx={C} cy={C} r={145} fill="url(#face)" />
          <Circle cx={C} cy={C} r={145} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={2} />
          <Circle cx={C} cy={C} r={74} fill="none" stroke="rgba(255,233,168,0.18)" strokeWidth={1} strokeDasharray="2 5" />

          {/* ticks */}
          {ticks.map((d) => {
            const big = d % 45 === 0;
            const mid = d % 15 === 0;
            const a = pt(140, d);
            const b = pt(140 - (big ? 13 : mid ? 8 : 4), d);
            return (
              <Line
                key={d}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={big ? '#FFE9A8' : mid ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.28)'}
                strokeWidth={big ? 2.2 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* degree numbers */}
          {[30, 60, 120, 150, 210, 240, 300, 330].map((d) => (
            <G key={d} rotation={d} origin={`${C}, ${C}`}>
              <SvgText x={C} y={C - 116} textAnchor="middle" fontSize={9.5} fontWeight="700" fill="rgba(255,255,255,0.42)">
                {d}
              </SvgText>
            </G>
          ))}

          {/* today's Thisai Soolam */}
          <G rotation={shoolam * 45} origin={`${C}, ${C}`}>
            <Path d={`M ${C} ${C - 140} L ${C - 8} ${C - 122} L ${C + 8} ${C - 122} Z`} fill="#FF5A5F" />
          </G>

          {/* rose: corners first, then cardinals */}
          {[45, 135, 225, 315].map((d) => (
            <G key={d} rotation={d} origin={`${C}, ${C}`}>
              <Path d={minor.left} fill="#F5D78A" />
              <Path d={minor.right} fill="#B8923A" />
            </G>
          ))}
          {[0, 90, 180, 270].map((d) => (
            <G key={d} rotation={d} origin={`${C}, ${C}`}>
              <Path d={major.left} fill={d === 0 ? '#FF7A7A' : '#EEF1FF'} />
              <Path d={major.right} fill={d === 0 ? '#C13B3B' : '#8E9AC9'} />
            </G>
          ))}

          {/* labels */}
          {DIRS.map((dir, i) => {
            const card = i % 2 === 0;
            const label = tamil ? (card ? dir.ta : dir.shortTa) : card ? dir.en : dir.shortEn;
            return (
              <G key={dir.en} rotation={i * 45} origin={`${C}, ${C}`}>
                <SvgText
                  x={C}
                  y={C - (card ? 100 : 98)}
                  textAnchor="middle"
                  fontSize={card ? (tamil ? 17 : 18) : tamil ? 11.5 : 11}
                  fontWeight="800"
                  fill={i === 0 ? '#FF8A8A' : card ? '#FFFFFF' : '#FFE9A8'}
                >
                  {label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </Animated.View>

      {/* fixed pointer + hub */}
      <Svg width={size} height={size} viewBox={`0 0 ${V} ${V}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d={`M ${C} 26 L ${C - 11} 2 L ${C + 11} 2 Z`} fill="#FFE9A8" stroke="#8A6420" strokeWidth={1.5} strokeLinejoin="round" />
      </Svg>
      <View style={styles.hubWrap} pointerEvents="none">
        <View style={styles.hubOuter}>
          <View style={styles.hub}>
            <Text style={styles.hubDeg}>{Math.round(heading) % 360}°</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hubWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  hubOuter: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#C9972F', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  hub: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#0B1230', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFE9A8' },
  hubDeg: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
});
