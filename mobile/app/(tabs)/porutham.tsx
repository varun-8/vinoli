import React, { useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { HeartHandshake, Sparkles } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';
import { computeFullMarriageMatch, PoruthamResult } from '../../src/vedic/porutham';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';

export default function PoruthamScreen() {
  const { lang, theme, t, savedProfiles } = useVinnoli();
  const insets = useSafeAreaInsets();

  const [brideName, setBrideName] = useState('');
  const [brideDate, setBrideDate] = useState('1996-08-22');
  const [brideTime, setBrideTime] = useState('09:15');
  const [bridePlace, setBridePlace] = useState<PlaceOption | null>(null);

  const [groomName, setGroomName] = useState('');
  const [groomDate, setGroomDate] = useState('1993-04-12');
  const [groomTime, setGroomTime] = useState('06:40');
  const [groomPlace, setGroomPlace] = useState<PlaceOption | null>(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<PoruthamResult | null>(null);

  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const scrollToY = (y: number) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y, animated: true });
    }, 180);
  };

  const runMatch = () => {
    if (!bridePlace || !groomPlace) {
      setErrorMsg(
        t(
          'மணமகள் மற்றும் மணமகன் இருவரின் பிறந்த ஊரையும் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.',
          'Please select both Bride and Groom birth places from the dropdown.'
        )
      );
      return;
    }
    setErrorMsg('');

    const res = computeFullMarriageMatch(
      {
        name: brideName.trim() || t('மணமகள்', 'Bride'),
        gender: 'female',
        date: brideDate,
        time: brideTime,
        place: bridePlace.label,
        lat: bridePlace.lat,
        lng: bridePlace.lng,
        timezone: bridePlace.timezone,
        ayanamsa: 'lahiri',
      },
      {
        name: groomName.trim() || t('மணமகன்', 'Groom'),
        gender: 'male',
        date: groomDate,
        time: groomTime,
        place: groomPlace.label,
        lat: groomPlace.lat,
        lng: groomPlace.lng,
        timezone: groomPlace.timezone,
        ayanamsa: 'lahiri',
      }
    );
    setResult(res);

    scaleAnim.setValue(0.78);
    Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();

    if (res.isMatched) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 750, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        ])
      ).start();
      spinAnim.setValue(0);
      Animated.timing(spinAnim, { toValue: 1, duration: 1400, useNativeDriver: true }).start();
    } else {
      pulseAnim.setValue(1);
    }
  };

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: theme.textPrimary }]}>
          {t('திருமண தசப் பொருத்தம் (10 Porutham)', 'Tamil Nadu 10-Porutham')}
        </Text>
        <Text style={[styles.subHead, { color: theme.textMuted }]}>
          {t(
            'பிறந்த தேதி, நேரம் & ஊர் அடிப்படையில் துல்லிய 10 பொருத்தம் + செவ்வாய் தோஷம் + தசா சந்தி ஆய்வு.',
            'Exact birth-time & place matching: 10-Porutham, Sevvai Dosham + Pariharam & Dasha Sandhi.'
          )}
        </Text>

        {/* Quick Fill from Saved Family Charts */}
        {savedProfiles.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
            {savedProfiles.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => {
                  setGroomName(p.name);
                  setGroomDate(p.date);
                  setGroomTime(p.time);
                  setGroomPlace({ label: p.place, lat: p.lat, lng: p.lng, timezone: p.timezone });
                }}
                style={[styles.chip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentBlue }}>
                  {t('மணமகன்:', 'Groom:')} {p.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Bride Card */}
        <LinearGradient colors={theme.gradientCard} style={[styles.card, { borderColor: theme.border, zIndex: 30 }]}>
          <Text style={[styles.overline, { color: theme.accentBlue }]}>{t('மணமகள் விபரம் (BRIDE)', 'BRIDE DETAILS')}</Text>
          <TextInput
            value={brideName}
            onChangeText={setBrideName}
            placeholder={t('மணமகள் பெயர்...', 'Enter bride name...')}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
          />
          <View style={styles.row2}>
            <DatePickerField label={t('பிறந்த தேதி', 'Date')} value={brideDate} onChange={setBrideDate} />
            <TimePickerField label={t('பிறந்த நேரம்', 'Time')} value={brideTime} onChange={setBrideTime} />
          </View>
          <PlaceAutocomplete
            label={t('பிறந்த ஊர்', 'Birth Place')}
            value={bridePlace}
            onFocusInput={() => scrollToY(160)}
            onSelect={setBridePlace}
          />
        </LinearGradient>

        {/* Groom Card */}
        <LinearGradient colors={theme.gradientCard} style={[styles.card, { borderColor: theme.border, zIndex: 20 }]}>
          <Text style={[styles.overline, { color: theme.green }]}>{t('மணமகன் விபரம் (GROOM)', 'GROOM DETAILS')}</Text>
          <TextInput
            value={groomName}
            onChangeText={setGroomName}
            placeholder={t('மணமகன் பெயர்...', 'Enter groom name...')}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
          />
          <View style={styles.row2}>
            <DatePickerField label={t('பிறந்த தேதி', 'Date')} value={groomDate} onChange={setGroomDate} />
            <TimePickerField label={t('பிறந்த நேரம்', 'Time')} value={groomTime} onChange={setGroomTime} />
          </View>
          <PlaceAutocomplete
            label={t('பிறந்த ஊர்', 'Birth Place')}
            value={groomPlace}
            onFocusInput={() => scrollToY(400)}
            onSelect={setGroomPlace}
          />
        </LinearGradient>

        {errorMsg ? <Text style={{ color: theme.rose, fontSize: 12, fontWeight: '600' }}>{errorMsg}</Text> : null}

        <Pressable onPress={runMatch}>
          <LinearGradient
            colors={theme.gradientPrimary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.matchBtn}
          >
            <HeartHandshake size={18} color="#FFF" />
            <Text style={styles.matchBtnText}>{t('10 பொருத்தம் & தோஷம் கணி', 'Check 10-Porutham & Dosha')}</Text>
          </LinearGradient>
        </Pressable>

        {result && (
          <>
            <Animated.View
              style={[
                styles.heroResult,
                {
                  backgroundColor: result.isMatched ? theme.greenSoft : theme.amberSoft,
                  borderColor: result.isMatched ? theme.green : theme.amber,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.matchBadgeCircle,
                  {
                    backgroundColor: result.isMatched ? theme.green : theme.amber,
                    transform: [{ scale: pulseAnim }, { rotate: result.isMatched ? spinInterpolate : '0deg' }],
                  },
                ]}
              >
                <Sparkles size={26} color="#FFF" />
              </Animated.View>
              <Text style={[styles.heroScore, { color: theme.textPrimary }]}>{result.totalScore} / 10</Text>
              <Text style={[styles.heroVerdict, { color: result.isMatched ? theme.green : theme.amber }]}>
                {result.isMatched ? `✨ ${t(result.verdictTa, result.verdictEn)} ✨` : t(result.verdictTa, result.verdictEn)}
              </Text>
              <Text style={[styles.heroStars, { color: theme.textMuted }]}>
                {brideName || t('மணமகள்', 'Bride')}: {result.brideNakTa} ({result.brideRasiTa}) ⇄{' '}
                {groomName || t('மணமகன்', 'Groom')}: {result.groomNakTa} ({result.groomRasiTa})
              </Text>
            </Animated.View>

            {result.sevvaiSummary && (
              <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                <Text style={[styles.overline, { color: theme.accentBlue }]}>
                  {t('செவ்வாய் தோஷம் & தசா சந்தி ஆய்வு', 'SEVVAI DOSHAM & DASHA SANDHI')}
                </Text>
                <Text style={[styles.itemNote, { color: theme.textPrimary, fontWeight: '700' }]}>
                  {lang === 'ta' ? result.sevvaiSummary.noteTa : result.sevvaiSummary.noteEn}
                </Text>
                <Text style={[styles.itemNote, { color: theme.textMuted }]}>
                  • {brideName || t('மணமகள்', 'Bride')}:{' '}
                  {lang === 'ta' ? result.sevvaiSummary.bride.noteTa : result.sevvaiSummary.bride.noteEn}
                </Text>
                <Text style={[styles.itemNote, { color: theme.textMuted }]}>
                  • {groomName || t('மணமகன்', 'Groom')}:{' '}
                  {lang === 'ta' ? result.sevvaiSummary.groom.noteTa : result.sevvaiSummary.groom.noteEn}
                </Text>
                <Text style={[styles.itemNote, { color: theme.textMuted }]}>
                  • {lang === 'ta' ? result.dashaSandhiNoteTa : result.dashaSandhiNoteEn}
                </Text>
              </View>
            )}

            <View style={[styles.tableCard, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
              {result.items.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    {
                      borderBottomColor: theme.border,
                      backgroundColor: idx % 2 === 1 ? theme.bgSubtle + '55' : 'transparent',
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: theme.textPrimary }]}>
                      {lang === 'ta' ? item.nameTa : item.nameEn}
                    </Text>
                    <Text style={[styles.itemNote, { color: theme.textMuted }]}>
                      {lang === 'ta' ? item.noteTa : item.noteEn}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.badge,
                      {
                        backgroundColor:
                          item.status === 'match'
                            ? theme.greenSoft
                            : item.status === 'partial'
                              ? theme.amberSoft
                              : theme.roseSoft,
                        color:
                          item.status === 'match'
                            ? theme.green
                            : item.status === 'partial'
                              ? theme.amber
                              : theme.rose,
                      },
                    ]}
                  >
                    {item.status === 'match' ? t('உண்டு', 'Match') : item.status === 'partial' ? t('மத்திமம்', 'Partial') : t('இல்லை', 'Avoid')}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 12, paddingBottom: 36 },
  heading: { fontSize: 21, fontWeight: '700' },
  subHead: { fontSize: 12, lineHeight: 17 },
  strip: { gap: 6 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  card: { borderRadius: 20, borderWidth: 1, padding: 15, gap: 10 },
  overline: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  matchBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  matchBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  heroResult: { borderRadius: 22, borderWidth: 1.5, padding: 20, alignItems: 'center', gap: 6 },
  matchBadgeCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  heroScore: { fontSize: 30, fontWeight: '800' },
  heroVerdict: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  heroStars: { fontSize: 12, textAlign: 'center', marginTop: 2 },
  tableCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  itemTitle: { fontSize: 13, fontWeight: '700' },
  itemNote: { fontSize: 11, marginTop: 2, lineHeight: 16 },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99 },
});
