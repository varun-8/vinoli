import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';

const STARS = Array.from({ length: 46 }, (_, i) => {
  const h = (n: number) => {
    const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: h(i * 3 + 1) * 340, y: h(i * 3 + 2) * 300, r: 0.5 + h(i * 3 + 3) * 1.2, o: 0.2 + h(i * 7 + 5) * 0.55 };
});

/** Saturn-night sky for a card: scattered stars and a ringed planet peeking from the corner. */
export function SkyCardBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 340 300" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="skyOrb" cx="35%" cy="30%" r="80%">
            <Stop offset="0" stopColor="#E8CFA0" />
            <Stop offset="0.55" stopColor="#B38B52" />
            <Stop offset="1" stopColor="#4B3519" />
          </RadialGradient>
        </Defs>
        {STARS.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" fillOpacity={s.o} />
        ))}
        <G opacity={0.5} rotation={-20} origin="318, 46">
          <Ellipse cx={318} cy={46} rx={104} ry={24} stroke="#E8CFA0" strokeWidth={1.8} fill="none" />
          <Ellipse cx={318} cy={46} rx={86} ry={19} stroke="#E8CFA0" strokeOpacity={0.5} strokeWidth={4} fill="none" />
        </G>
        <Circle cx={318} cy={46} r={42} fill="url(#skyOrb)" fillOpacity={0.9} />
        <Circle cx={318} cy={46} r={42} fill="none" stroke="rgba(255,233,168,0.25)" strokeWidth={1} />
      </Svg>
    </View>
  );
}
