import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useVinnoliAppearance } from '../../context/AppContext';

const ORBIT = 15;

/** One shimmering placeholder line: a soft highlight sweeps across it. */
function Shimmer({ width, delay }: { width: `${number}%`; delay: number }) {
  const { theme, reduceMotion } = useVinnoliAppearance();
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(240);
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(x, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [x, delay, reduceMotion]);
  if (reduceMotion) return <View style={[styles.line, { width, backgroundColor: theme.bgSubtle }]} />;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.line, { width, backgroundColor: theme.bgSubtle }]}>
      <Animated.View style={{ ...StyleSheet.absoluteFill, width: w * 0.5, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.5, w] }) }] }}>
        <LinearGradient colors={['transparent', theme.border, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

/** "Reading your chart" loader: three lights orbit a pulsing star while the status line cycles, over shimmering text lines. */
export function Thinking({ phrases }: { phrases: string[] }) {
  const { theme, reduceMotion, t } = useVinnoliAppearance();
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const swap = useRef(new Animated.Value(1)).current;
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [spin, pulse, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !phrases.length) return;
    let alive = true;
    const id = setInterval(() => {
      Animated.timing(swap, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
        if (!alive) return;
        setI((n) => (n + 1) % phrases.length);
        Animated.timing(swap, { toValue: 1, duration: 260, useNativeDriver: true }).start();
      });
    }, 2000);
    return () => {
      alive = false;
      clearInterval(id);
      swap.stopAnimation();
    };
  }, [swap, phrases.length, reduceMotion]);

  const dots = [0, 120, 240].map((deg, k) => (
    <Animated.View
      key={deg}
      style={[styles.host, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: [`${deg}deg`, `${deg + 360}deg`] }) }] }]}
    >
      <View style={[styles.dot, { backgroundColor: k === 0 ? theme.accentBlue : k === 1 ? theme.rose : theme.gold, transform: [{ translateX: ORBIT }] }]} />
    </Animated.View>
  ));

  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.row}>
        <View style={styles.orb}>
          <View style={[styles.ring, { borderColor: theme.border }]} />
          {!reduceMotion && dots}
          <Animated.Text style={[styles.star, { color: theme.accentBlue }, !reduceMotion && { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }] }]}>✦</Animated.Text>
        </View>
        <Animated.Text accessibilityLiveRegion="polite" style={[styles.phrase, { color: theme.textPrimary }, !reduceMotion && { opacity: swap, transform: [{ translateY: swap.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }] }]} numberOfLines={1}>
          {reduceMotion ? t('பதில் தயாராகிறது…', 'Preparing the answer…') : phrases[i % phrases.length]}
        </Animated.Text>
      </View>
      <View style={{ gap: 7 }}>
        <Shimmer width="92%" delay={0} />
        <Shimmer width="74%" delay={180} />
        <Shimmer width="58%" delay={360} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orb: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: ORBIT * 2, height: ORBIT * 2, borderRadius: ORBIT, borderWidth: 1 },
  host: { position: 'absolute', width: 0, height: 0, left: 22, top: 22, alignItems: 'flex-start', justifyContent: 'flex-start' },
  dot: { position: 'absolute', width: 7, height: 7, borderRadius: 4, marginLeft: -3.5, marginTop: -3.5 },
  star: { fontSize: 16, fontWeight: '800' },
  phrase: { flex: 1, fontSize: 14.5, fontWeight: '700' },
  line: { height: 9, borderRadius: 5, overflow: 'hidden' },
});
