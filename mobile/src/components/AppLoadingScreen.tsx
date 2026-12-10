import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

interface AppLoadingScreenProps {
  error?: string | null;
  onRetry?: () => void;
}

/** Fast, animated startup loading screen with error recovery fallback. */
export function AppLoadingScreen({ error, onRetry }: AppLoadingScreenProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 8,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, scale, glow]);

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.center, { opacity, transform: [{ scale }] }]}>
        <View style={styles.logoWrap}>
          <Animated.View pointerEvents="none" style={[styles.halo, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.7] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) }] }]} />
          <Image source={require('../../assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.brand}>விண்ணொளி</Text>
        <Text style={styles.brandEn}>VINNOLI</Text>
        <Text style={styles.tagline}>வேத ஜோதிடம் · பஞ்சாங்கம்</Text>

        {error ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
            {onRetry ? (
              <Pressable onPress={onRetry} style={styles.retryBtn} accessibilityRole="button">
                <Text style={styles.retryText}>மீண்டும் முயல் · Retry</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <ActivityIndicator size="small" color="#FBBF24" style={styles.spinner} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1026',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  center: {
    alignItems: 'center',
    gap: 8,
  },
  logoWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  halo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(251,191,36,0.22)' },
  logo: {
    width: 112,
    height: 112,
  },
  brandEn: { color: '#FBBF24', fontSize: 12, fontWeight: '800', letterSpacing: 4, marginTop: -2 },
  brand: {
    color: '#F8FAFC',
    fontSize: 32,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  tagline: {
    color: '#94A3B8',
    fontSize: 13.5,
  },
  spinner: {
    marginTop: 18,
  },
  errBox: {
    marginTop: 16,
    alignItems: 'center',
    gap: 10,
    maxWidth: 300,
  },
  errText: {
    color: '#FCA5A5',
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 24,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 14,
  },
  retryText: {
    color: '#0B1026',
    fontSize: 14,
    fontWeight: '700',
  },
});
