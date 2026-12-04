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
  }, [opacity, scale]);

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.center, { opacity, transform: [{ scale }] }]}>
        <Image source={require('../../assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.brand}>Vinnoli</Text>
        <Text style={styles.tagline}>Vedic Astrology & Panchangam</Text>

        {error ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
            {onRetry ? (
              <Pressable onPress={onRetry} style={styles.retryBtn} accessibilityRole="button">
                <Text style={styles.retryText}>Retry</Text>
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
  logo: {
    width: 112,
    height: 112,
    marginBottom: 8,
  },
  brand: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '700',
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
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    color: '#0B1026',
    fontSize: 14,
    fontWeight: '700',
  },
});
