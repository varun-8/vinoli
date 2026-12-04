import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

/** Thin horizontal value bar. */
export function Bar({ value, max, color, track, height = 8 }: { value: number; max: number; color: string; track: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const p = useRef(new Animated.Value(0)).current;
  // Fills smoothly on first show and glides whenever the value changes.
  useEffect(() => {
    Animated.timing(p, { toValue: pct, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, p]);
  return (
    <View style={[styles.track, { backgroundColor: track, height, borderRadius: height / 2 }]}>
      <Animated.View style={{ width: p.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_TA = ['ஜன.', 'பிப்.', 'மார்.', 'ஏப்.', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக.', 'செப்.', 'அக்.', 'நவ.', 'டிச.'];

/** "04 Mar 2019" / "04 மார். 2019" without relying on Intl. */
export function fmtDate(iso: string, ta: boolean): string {
  const d = new Date(iso);
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${day} ${(ta ? MONTHS_TA : MONTHS_EN)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function dms(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Math.floor(((deg - d) * 60 - m) * 60);
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', alignSelf: 'stretch' },
});
