import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, LocateFixed, MapPin } from 'lucide-react-native';
import * as Location from 'expo-location';
import { AppLocation, DEFAULT_LOCATION, useVinnoli } from '../context/AppContext';
import { PlaceAutocomplete, PlaceOption } from './PlaceAutocomplete';
import { PressScale } from './ui';

/**
 * Shown every time the app opens (after onboarding) so the user confirms the
 * location used for Panchangam, Rahu Kalam, sunrise and the calendar.
 */
export function LocationConfirm() {
  const { theme, t, onboarded, ready, location, locationConfirmed, locationPickerOpen, confirmLocation } =
    useVinnoli();
  const [picked, setPicked] = useState<PlaceOption | null>(null);
  const [changing, setChanging] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const visible = ready && onboarded && (!locationConfirmed || locationPickerOpen);

  useEffect(() => {
    if (visible) {
      setPicked(null);
      setChanging(false);
      setError('');
    }
  }, [visible]);

  const useDevice = async () => {
    setLocating(true);
    setError('');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setError(t('இருப்பிட அனுமதி மறுக்கப்பட்டது', 'Location permission denied'));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let label = t('என் இருப்பிடம்', 'My location');
      try {
        const [g] = await Location.reverseGeocodeAsync(pos.coords);
        if (g) label = [g.city || g.subregion || g.name, g.region, g.country].filter(Boolean).join(', ');
      } catch {
        // keep generic label
      }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      const next: AppLocation = {
        label,
        lat: Number(pos.coords.latitude.toFixed(4)),
        lng: Number(pos.coords.longitude.toFixed(4)),
        timezone: tz,
      };
      confirmLocation(next);
    } catch {
      setError(t('இருப்பிடம் கிடைக்கவில்லை', 'Could not get your location'));
    } finally {
      setLocating(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <LinearGradient
            colors={theme.gradientHero}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.head}
          >
            <View style={styles.pin}>
              <MapPin size={22} color="#fff" />
            </View>
            <Text style={styles.headTitle}>{t('உங்கள் இருப்பிடம்', 'Confirm your location')}</Text>
            <Text style={styles.headSub}>
              {t(
                'பஞ்சாங்கம், ராகு காலம், சூரிய உதயம் இந்த இடத்தைப் பொறுத்தது',
                'Panchangam, Rahu Kalam and sunrise depend on where you are'
              )}
            </Text>
          </LinearGradient>

          <View style={styles.body}>
            {!changing ? (
              <>
                <View style={[styles.locRow, { backgroundColor: theme.bgSubtle }]}>
                  <MapPin size={16} color={theme.accentBlue} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.locName, { color: theme.textPrimary }]} numberOfLines={2}>
                      {location.label}
                    </Text>
                    <Text style={[styles.locSub, { color: theme.textMuted }]}>
                      {location.lat.toFixed(2)}°N · {location.lng.toFixed(2)}°E · {location.timezone}
                    </Text>
                  </View>
                </View>

                <PressScale onPress={() => confirmLocation()}>
                  <LinearGradient colors={theme.gradientPrimary} style={styles.primaryBtn}>
                    <Check size={16} color="#fff" />
                    <Text style={styles.primaryText}>{t('உறுதி செய்', 'Confirm')}</Text>
                  </LinearGradient>
                </PressScale>

                <View style={styles.secRow}>
                  <Pressable
                    onPress={() => setChanging(true)}
                    style={[styles.secBtn, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.secText, { color: theme.textPrimary }]}>
                      {t('மாற்று', 'Change')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={useDevice}
                    disabled={locating}
                    style={[styles.secBtn, { borderColor: theme.border }]}
                  >
                    {locating ? (
                      <ActivityIndicator size="small" color={theme.accentBlue} />
                    ) : (
                      <>
                        <LocateFixed size={14} color={theme.accentBlue} />
                        <Text style={[styles.secText, { color: theme.textPrimary }]}>
                          {t('என் இடம்', 'Use GPS')}
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <PlaceAutocomplete
                  label={t('நகரம்', 'City')}
                  value={picked}
                  onSelect={setPicked}
                />
                <PressScale
                  disabled={!picked}
                  onPress={() => picked && confirmLocation(picked)}
                  style={{ opacity: picked ? 1 : 0.45 }}
                >
                  <LinearGradient colors={theme.gradientPrimary} style={styles.primaryBtn}>
                    <Check size={16} color="#fff" />
                    <Text style={styles.primaryText}>{t('இதை பயன்படுத்து', 'Use this place')}</Text>
                  </LinearGradient>
                </PressScale>
                <View style={styles.secRow}>
                  <Pressable
                    onPress={() => setChanging(false)}
                    style={[styles.secBtn, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.secText, { color: theme.textPrimary }]}>{t('பின்', 'Back')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => confirmLocation(DEFAULT_LOCATION)}
                    style={[styles.secBtn, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.secText, { color: theme.textPrimary }]}>Chennai</Text>
                  </Pressable>
                </View>
              </>
            )}
            {error ? <Text style={[styles.err, { color: theme.rose }]}>{error}</Text> : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,5,12,0.6)', justifyContent: 'center', padding: 22 },
  sheet: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  head: { padding: 22, gap: 6 },
  pin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  headTitle: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  headSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, lineHeight: 18 },
  body: { padding: 18, gap: 12 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 16 },
  locName: { fontSize: 15, fontWeight: '700' },
  locSub: { fontSize: 11, marginTop: 2 },
  primaryBtn: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
  },
  primaryText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  secRow: { flexDirection: 'row', gap: 10 },
  secBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  secText: { fontSize: 13, fontWeight: '700' },
  err: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
