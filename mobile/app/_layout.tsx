import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LocationConfirm } from '../src/components/LocationConfirm';
import {
  HindMadurai_400Regular,
  HindMadurai_500Medium,
  HindMadurai_600SemiBold,
  HindMadurai_700Bold,
  useFonts,
} from '@expo-google-fonts/hind-madurai';
import { AppProvider, useVinnoli } from '../src/context/AppContext';

function RootNavigator() {
  const { ready, onboarded, theme } = useVinnoli();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!ready) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) {
      router.replace('/onboarding');
    }
  }, [ready, onboarded, segments, router]);

  return (
    <>
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 280, gestureEnabled: true, contentStyle: { backgroundColor: theme.bgCanvas } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="charts" options={{ headerShown: false }} />
      <Stack.Screen name="temples" options={{ headerShown: false }} />
      <Stack.Screen name="canvas" options={{ headerShown: false }} />
      <Stack.Screen name="newchart" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
      <Stack.Screen name="muhurtham" options={{ headerShown: false }} />
      <Stack.Screen name="ai-prompt" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
      <Stack.Screen name="jathagam-detail" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="compass" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
    </Stack>
    <LocationConfirm />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    HindMadurai_400Regular,
    HindMadurai_500Medium,
    HindMadurai_600SemiBold,
    HindMadurai_700Bold,
  });
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
