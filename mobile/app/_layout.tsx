import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLoadingScreen } from '../src/components/AppLoadingScreen';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { LocationConfirm } from '../src/components/LocationConfirm';
import { AppProvider, useVinnoli } from '../src/context/AppContext';
import { ensureResourcesInstalled, subscribeFontsReady } from '../src/services/resources';
import { loadAiConfig } from '../src/services/aiConfig';
import { useWebTypefaces } from '../src/services/useWebTypefaces';
import { loadIndiaHolidays } from '../src/services/holidays';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  useWebTypefaces();
  const { ready, onboarded, theme, initError, retryInit } = useVinnoli();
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

  // Warm the data other screens will ask for, after the first screen has had time to paint.
  useEffect(() => {
    if (!ready || initError) return;
    const h = setTimeout(() => {
      void loadAiConfig();
      void loadIndiaHolidays();
    }, 700);
    return () => clearTimeout(h);
  }, [ready, initError]);

  if (!ready || initError) {
    return <AppLoadingScreen error={initError} onRetry={retryInit} />;
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'ios_from_right',
          animationDuration: 220,
          gestureEnabled: true,
          freezeOnBlur: true,
          contentStyle: { backgroundColor: theme.bgCanvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="charts" options={{ headerShown: false }} />
        <Stack.Screen name="notes" options={{ headerShown: false }} />
        <Stack.Screen name="canvas" options={{ headerShown: false }} />
        <Stack.Screen name="newchart" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
        <Stack.Screen name="muhurtham" options={{ headerShown: false }} />
        <Stack.Screen name="ai-prompt" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
        <Stack.Screen name="ai-chat" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
        <Stack.Screen name="jathagam-detail" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="compass" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
      </Stack>
      <LocationConfirm />
    </>
  );
}

export default function RootLayout() {
  const [, setFontsVersion] = useState(0);

  useEffect(() => {
    const unsub = subscribeFontsReady(() => setFontsVersion((v) => v + 1));
    void ensureResourcesInstalled();
    return unsub;
  }, []);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <RootNavigator />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
