import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { useVinnoliAppearance } from '../../context/AppContext';
import { Fit, ZONES } from './vastu';

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (cx: number, cy: number, r: number, deg: number) => ({ x: cx + r * Math.sin(rad(deg)), y: cy - r * Math.cos(rad(deg)) });

function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p = [pt(cx, cy, r1, a0), pt(cx, cy, r1, a1), pt(cx, cy, r0, a1), pt(cx, cy, r0, a0)];
  return `M${p[0].x},${p[0].y} A${r1},${r1} 0 0 1 ${p[1].x},${p[1].y} L${p[2].x},${p[2].y} A${r0},${r0} 0 0 0 ${p[3].x},${p[3].y} Z`;
}

interface Props {
  size: number;
  /** current heading in degrees (0 = north); the needle points here on the fixed wheel */
  heading: number | null;
  fits: Fit[];
  current: number;
  tamil: boolean;
}

const Sectors = React.memo(function Sectors({ size, fits, current, tamil }: Omit<Props, 'heading'>) {
  const { theme } = useVinnoliAppearance();
  const c = size / 2;
  const r1 = c - 4;
  const r0 = r1 * 0.46;
  const rl = (r0 + r1) / 2;
  return <>{ZONES.map((z, i) => {
          const a0 = i * 22.5 - 11.25 + 0.8;
          const a1 = i * 22.5 + 11.25 - 0.8;
          const f = fits[i];
          const on = i === current;
          const p = pt(c, c, rl, i * 22.5);
          const tone = f === 'ideal' ? theme.greenSoft : f === 'avoid' ? theme.roseSoft : f === 'ok' ? theme.accentBlueSoft : theme.bgSubtle;
          return (
            <G key={z.en}>
              <Path d={sector(c, c, r0, r1, a0, a1)} fill={tone} stroke={on ? theme.accentBlue : theme.border} strokeWidth={on ? 2 : 1} />
              <SvgText x={p.x} y={p.y + 3.5} fill={theme.textPrimary} fontSize={i % 2 === 0 ? 11 : 9} fontWeight={i % 2 === 0 ? '800' : '600'} textAnchor="middle">
                {tamil ? z.shortTa : z.shortEn}
              </SvgText>
            </G>
          );
        })}</>;
});

/** Fixed north-up wheel. Only the needle changes on every heading update. */
export function VastuWheel({ size, heading, fits, current, tamil }: Props) {
  const { theme } = useVinnoliAppearance();
  const c = size / 2;
  const r0 = (c - 4) * 0.46;
  const tip = heading === null ? null : pt(c, c, r0 - 6, heading);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Sectors size={size} fits={fits} current={current} tamil={tamil} />
        <Circle cx={c} cy={c} r={r0 - 2} fill={theme.bgCanvas} stroke={theme.border} />
        {tip && <Line x1={c} y1={c} x2={tip.x} y2={tip.y} stroke={theme.accentBlue} strokeWidth={3} strokeLinecap="round" />}
        <Circle cx={c} cy={c} r={5} fill={theme.accentBlue} />
      </Svg>
    </View>
  );
}
