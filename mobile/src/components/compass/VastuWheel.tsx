import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { FIT_COLOR, Fit, ZONES } from './vastu';

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (cx: number, cy: number, r: number, deg: number) => ({ x: cx + r * Math.sin(rad(deg)), y: cy - r * Math.cos(rad(deg)) });

function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = [pt(cx, cy, r1, a0), pt(cx, cy, r1, a1), pt(cx, cy, r0, a1), pt(cx, cy, r0, a0)];
  return `M${p[0].x},${p[0].y} A${r1},${r1} 0 0 1 ${p[1].x},${p[1].y} L${p[2].x},${p[2].y} A${r0},${r0} 0 0 0 ${p[3].x},${p[3].y} Z`;
}

interface Props {
  size: number;
  /** current heading in degrees (0 = north); the needle points here on the fixed wheel */
  heading: number;
  fits: Fit[];
  current: number;
  tamil: boolean;
}

/** Fixed (north-up) 16-zone Vastu wheel coloured by how well each zone suits the chosen item. */
export function VastuWheel({ size, heading, fits, current, tamil }: Props) {
  const c = size / 2;
  const r1 = c - 4;
  const r0 = r1 * 0.46;
  const rl = (r0 + r1) / 2;
  const tip = pt(c, c, r0 - 6, heading);
  const base1 = pt(c, c, 8, heading + 90);
  const base2 = pt(c, c, 8, heading - 90);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {ZONES.map((z, i) => {
          const a0 = i * 22.5 - 11.25 + 0.8;
          const a1 = i * 22.5 + 11.25 - 0.8;
          const f = fits[i];
          const on = i === current;
          const p = pt(c, c, rl, i * 22.5);
          return (
            <G key={z.en}>
              <Path d={sector(c, c, r0, r1, a0, a1)} fill={FIT_COLOR[f]} fillOpacity={on ? 0.95 : f === 'neutral' ? 0.18 : 0.5} stroke={on ? '#FFE9A8' : 'rgba(255,255,255,0.14)'} strokeWidth={on ? 2.5 : 1} />
              <SvgText x={p.x} y={p.y + 3.5} fill="#FFFFFF" fontSize={i % 2 === 0 ? 11 : 9} fontWeight={i % 2 === 0 ? '800' : '600'} textAnchor="middle" opacity={on || f !== 'neutral' ? 1 : 0.7}>
                {tamil ? z.shortTa : z.shortEn}
              </SvgText>
            </G>
          );
        })}
        <Circle cx={c} cy={c} r={r0 - 2} fill="rgba(12,19,48,0.85)" stroke="rgba(255,233,168,0.35)" strokeWidth={1} />
        <Line x1={c} y1={c} x2={tip.x} y2={tip.y} stroke="#FFE9A8" strokeWidth={3} strokeLinecap="round" />
        <Path d={`M${tip.x},${tip.y} L${base1.x},${base1.y} L${base2.x},${base2.y} Z`} fill="#FFE9A8" />
        <Circle cx={c} cy={c} r={5} fill="#FFE9A8" />
      </Svg>
    </View>
  );
}
