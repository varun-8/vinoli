import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * A soft shining glow that blooms behind a chart once and fades away.
 * Place it as the first child of a relatively positioned wrapper; it ignores touches.
 */
export function GlowPulse({ color = '#F2B84B', onDone }: { color?: string; onDone?: () => void }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => onDone?.());
  }, [p, onDone]);
  return (
    <View pointerEvents="none" style={styles.wrap}>
      <Animated.View
        style={[
          styles.glow,
          {
            opacity: p.interpolate({ inputRange: [0, 0.3, 0.55, 1], outputRange: [0, 1, 0.75, 0] }),
            transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.15] }) }],
          },
        ]}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="g" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity="0.75" />
              <Stop offset="0.45" stopColor={color} stopOpacity="0.32" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#g)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: '135%', aspectRatio: 1 },
});
