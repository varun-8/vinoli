import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Location from 'expo-location';
import { bearingDelta } from './directions';

type Status = 'starting' | 'live' | 'denied' | 'unavailable';

export function useCompassHeading() {
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(!AppState.currentState || AppState.currentState === 'active');
  const [attempt, setAttempt] = useState(0);
  const supportsSensor = Platform.OS !== 'web';
  const [status, setStatus] = useState<Status>(supportsSensor ? 'starting' : 'unavailable');
  const [reading, setReading] = useState<Location.LocationHeadingObject | null>(null);
  const active = focused && foreground;

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!active || !supportsSensor) return;
    let alive = true;
    let latest: Location.LocationHeadingObject | undefined;
    let update: ReturnType<typeof setTimeout> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let subscription: Location.LocationSubscription | undefined;
    setStatus('starting');
    setReading(null);

    void (async () => {
      try {
        const existing = await Location.getForegroundPermissionsAsync();
        if (!alive) return;
        const permission = existing.granted || !existing.canAskAgain ? existing : await Location.requestForegroundPermissionsAsync();
        if (!alive) return;
        if (!permission.granted) { setStatus('denied'); return; }
        timeout = setTimeout(() => { if (alive) setStatus('unavailable'); }, 6500);
        subscription = await Location.watchHeadingAsync(value => {
          if (!alive || !Number.isFinite(value.magHeading) || value.magHeading < 0) return;
          latest = value;
          if (update !== undefined) return;
          update = setTimeout(() => {
            update = undefined;
            if (!alive || !latest) return;
            const sample = latest;
            clearTimeout(timeout);
            setStatus('live');
            setReading(previous => previous?.accuracy === sample.accuracy &&
              Math.abs(bearingDelta(sample.magHeading, previous.magHeading)) < 1 &&
              (previous.trueHeading === sample.trueHeading || (previous.trueHeading >= 0 && sample.trueHeading >= 0 &&
                Math.abs(bearingDelta(sample.trueHeading, previous.trueHeading)) < 1)) ? previous : sample);
          }, 90);
        });
        if (!alive) subscription.remove();
      } catch {
        clearTimeout(timeout);
        if (alive) setStatus('unavailable');
      }
    })();

    return () => {
      alive = false;
      clearTimeout(update);
      clearTimeout(timeout);
      subscription?.remove();
    };
  }, [active, attempt, supportsSensor]);

  return { active, reading: active ? reading : null, status, supportsSensor, retry: () => setAttempt(n => n + 1) };
}
