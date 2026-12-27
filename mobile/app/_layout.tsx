import React, { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CalendarWidgetSync } from '../src/widgets/CalendarWidgetSync';
import { AppLock, useAppLocked } from '../src/components/AppLock';
import { AppLoadingScreen } from '../src/components/AppLoadingScreen';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { LocationConfirm } from '../src/components/LocationConfirm';
import { AppProvider, useVinnoli, useVinnoliAppearance } from '../src/context/AppContext';
import { ensureResourcesInstalled, subscribeFontsReady } from '../src/services/resources';
import { isChartScreen } from '../src/services/recentChartNavigation';
import { useWebTypefaces } from '../src/services/useWebTypefaces';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  useWebTypefaces();
  const locked = useAppLocked();
  const { dark, reduceMotion } = useVinnoliAppearance();
  const { ready, onboarded, theme, initError, retryInit, activeInput, markChartOpened } = useVinnoli();
  const navigationTheme = useMemo(() => ({
    ...(dark ? DarkTheme : DefaultTheme),
    colors: {
      primary: theme.accentBlue,
      background: theme.bgCanvas,
      card: theme.bgSurface,
      text: theme.textPrimary,
      border: theme.border,
      notification: theme.rose,
    },
  }), [dark, theme]);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (!ready || initError) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) {
      router.replace('/onboarding');
    }
  }, [ready, initError, onboarded, segments, router]);

  const chartScreen = isChartScreen(segments);
  useEffect(() => {
    if (ready && onboarded && !initError && chartScreen) markChartOpened(activeInput.id);
  }, [ready, onboarded, initError, chartScreen, activeInput.id, markChartOpened]);

  if (!ready || initError) {
    return <AppLoadingScreen error={initError} onRetry={retryInit} />;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduceMotion ? 'none' : 'ios_from_right',
          animationDuration: 220,
          gestureEnabled: true,
          freezeOnBlur: true,
          contentStyle: { backgroundColor: theme.bgCanvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade' }} />
        <Stack.Screen name="charts" options={{ headerShown: false }} />
        <Stack.Screen name="notes" options={{ headerShown: false }} />
        <Stack.Screen name="canvas" options={{ headerShown: false }} />
        <Stack.Screen name="newchart" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
        <Stack.Screen name="muhurtham" options={{ headerShown: false }} />
        <Stack.Screen name="muhurtham-shortlist" options={{ headerShown: false }} />
        <Stack.Screen name="ai-prompt" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
        <Stack.Screen name="ai-chat" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
        <Stack.Screen name="jathagam-detail" options={{ headerShown: false }} />
        <Stack.Screen name="jathagam-compare" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="compass" options={{ headerShown: false, animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
      </Stack>
      {!locked && <LocationConfirm />}
      <CalendarWidgetSync />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [, setFontsVersion] = useState(0);

  useEffect(() => {
    // Web already serves local fonts through useWebTypefaces.
    if (Platform.OS === 'web') return;
    const unsub = subscribeFontsReady(() => setFontsVersion((v) => v + 1));
    void ensureResourcesInstalled();
    return unsub;
  }, []);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <AppLock><RootNavigator /></AppLock>
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
