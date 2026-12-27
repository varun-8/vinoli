import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { useVinnoliAppearance } from '../../context/AppContext';
import { bearingDelta, DIRS } from './directions';

const C = 140;
const point = (radius: number, degrees: number) => {
  const radians = degrees * Math.PI / 180;
  return [C + radius * Math.sin(radians), C - radius * Math.cos(radians)];
};
const tickPath = (step: number, start: number, inset: number, excludeMajor = false) => Array.from(
  { length: 360 / step },
  (_, index) => {
    const angle = index * step + start;
    return excludeMajor && angle % 45 === 0 ? '' : 'M' + point(128, angle).join(',') + ' L' + point(inset, angle).join(',');
  },
).join(' ');
const MINOR_TICKS = tickPath(5, 0, 123, true);
const MAJOR_TICKS = tickPath(45, 0, 117);

const Dial = React.memo(function Dial({ tamil, sun, moon, lock }: {
  tamil: boolean; sun: number | null; moon: number | null; lock: number | null;
}) {
  const { theme } = useVinnoliAppearance();
  return (
    <Svg width="100%" height="100%" viewBox="0 0 280 280">
      <Circle cx={C} cy={C} r={135} fill={theme.bgCanvas} stroke={theme.border} strokeWidth={2} />
      <Circle cx={C} cy={C} r={111} fill={theme.bgSurface} stroke={theme.border} />
      <Path d={MINOR_TICKS} stroke={theme.border} strokeWidth={1.5} />
      <Path d={MAJOR_TICKS} stroke={theme.textMuted} strokeWidth={2} />
      {DIRS.map((direction, index) => (
        <G key={direction.en} rotation={index * 45} origin="140,140">
          <SvgText x={C} y={56} fontSize={index % 2 === 0 ? 15 : 11} textAnchor="middle"
            fontWeight="800" fill={index === 0 ? theme.rose : theme.textPrimary}>
            {tamil ? direction.shortTa : direction.shortEn}
          </SvgText>
        </G>
      ))}
      <Path d="M140 75 L152 140 L140 135 L128 140 Z" fill={theme.rose} />
      <Path d="M140 205 L152 140 L140 145 L128 140 Z" fill={theme.accentBlue} />
      <Circle cx={C} cy={C} r={8} fill={theme.bgSurface} stroke={theme.gold} strokeWidth={2} />
      {([
        [sun, 122, theme.gold],
        [moon, 112, theme.indigo],
        [lock, 103, theme.green],
      ] as const).map(([angle, radius, color]) => {
        if (angle === null) return null;
        const [x, y] = point(radius, angle);
        return <Circle key={radius} cx={x} cy={y} r={6} fill={color} stroke={theme.bgSurface} strokeWidth={2} />;
      })}
    </Svg>
  );
});

export function TamilCompass({ size, heading, sun = null, moon = null, lock = null, tamil }: {
  size: number; heading: number; sun?: number | null; moon?: number | null; lock?: number | null; tamil: boolean;
}) {
  const { reduceMotion, theme } = useVinnoliAppearance();
  const turn = useRef(new Animated.Value(-heading)).current;
  const lastAngle = useRef(heading);
  const cumulative = useRef(-heading);
  useEffect(() => {
    cumulative.current -= bearingDelta(heading, lastAngle.current);
    lastAngle.current = heading;
    if (reduceMotion) {
      turn.setValue(cumulative.current);
      return;
    }
    const motion = Animated.timing(turn, { toValue: cumulative.current, duration: 130, useNativeDriver: true, isInteraction: false });
    motion.start();
    return () => motion.stop();
  }, [heading, reduceMotion, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });

  return (
    <View pointerEvents="none" style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
        <Dial tamil={tamil} sun={sun} moon={moon} lock={lock} />
      </Animated.View>
      <View style={[styles.pointer, { borderTopColor: theme.accentBlue, borderLeftColor: 'transparent', borderRightColor: 'transparent' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pointer: { alignSelf: 'center', position: 'absolute', top: 0, borderTopWidth: 11, borderLeftWidth: 7, borderRightWidth: 7 },
});
