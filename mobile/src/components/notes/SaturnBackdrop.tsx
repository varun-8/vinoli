import React, { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';

/** Deep-space backdrop for the Saturn tab: night gradient, faint stars and a ringed planet. */
export function SaturnBackdrop() {
  const { width, height } = useWindowDimensions();
  const stars = useMemo(() => {
    const h = (n: number) => {
      const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    return Array.from({ length: 70 }, (_, i) => ({ x: h(i * 3 + 1), y: h(i * 3 + 2), r: 0.5 + h(i * 3 + 3) * 1.3, o: 0.2 + h(i * 7 + 5) * 0.6 }));
  }, []);
  const cx = width - 44;
  const cy = 150;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#080618', '#14103A', '#0B0822']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="sat" cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#E8CFA0" />
            <Stop offset="0.55" stopColor="#B38B52" />
            <Stop offset="1" stopColor="#4B3519" />
          </RadialGradient>
        </Defs>
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x * width} cy={s.y * height} r={s.r} fill="#FFFFFF" fillOpacity={s.o} />
        ))}
        <G opacity={0.55} rotation={-20} origin={`${cx}, ${cy}`}>
          <Ellipse cx={cx} cy={cy} rx={150} ry={34} stroke="#E8CFA0" strokeWidth={2.2} fill="none" />
          <Ellipse cx={cx} cy={cy} rx={125} ry={27} stroke="#E8CFA0" strokeOpacity={0.5} strokeWidth={5} fill="none" />
          <Ellipse cx={cx} cy={cy} rx={170} ry={39} stroke="#E8CFA0" strokeOpacity={0.3} strokeWidth={1} fill="none" />
        </G>
        <Circle cx={cx} cy={cy} r={62} fill="url(#sat)" fillOpacity={0.95} />
        <G opacity={0.9} rotation={-20} origin={`${cx}, ${cy}`}>
          <Ellipse cx={cx} cy={cy + 1} rx={150} ry={34} stroke="#F2DDB4" strokeWidth={2.4} strokeDasharray="0 0" fill="none" strokeOpacity={0} />
        </G>
        <Circle cx={cx} cy={cy} r={62} fill="none" stroke="rgba(255,233,168,0.25)" strokeWidth={1} />
      </Svg>
    </View>
  );
}
