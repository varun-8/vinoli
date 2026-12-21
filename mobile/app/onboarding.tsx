import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { useVinnoli } from '../src/context/AppContext';
import { DatePickerField, TimePickerField } from '../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal } from '../src/components/ui';
import { getCachedResourceUri } from '../src/services/resources';

export default function OnboardingScreen() {
  const { lang, setLang, theme, t, addFamilyProfile, skipOnboarding } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [date, setDate] = useState('1995-05-15');
  const [time, setTime] = useState('08:30');
  const [place, setPlace] = useState<PlaceOption | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const scrollToPlace = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 180);
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 7, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleSave = () => {
    if (!place) {
      setErrorMsg(t('பிறந்த ஊரைப் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.', 'Please select your birth place from the dropdown.'));
      return;
    }
    setErrorMsg('');
    addFamilyProfile(
      {
        name: name.trim() || t('என் ஜாதகம்', 'My Chart'),
        gender: 'other',
        date,
        time,
        place: place.label,
        lat: place.lat,
        lng: place.lng,
        timezone: place.timezone,
        ayanamsa: 'lahiri',
      },
      'self',
      true
    );
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bgCanvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView ref={scrollRef} contentContainerStyle={[pageStyles.column, styles.container]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[styles.heroCard, { paddingTop: insets.top + 14 }]}>
        <SkyCardBackground planet="Ju" />
        <View style={styles.topRow}>
          <View style={styles.langWrap}>
            {(['ta', 'en'] as const).map((l) => (
              <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: lang === l }} onPress={() => setLang(l)} style={[styles.langBtn, lang === l && styles.langOn]}>
                <Text style={[styles.langText, lang === l && { color: '#1B2A55' }]}>{l === 'ta' ? 'தமிழ்' : 'English'}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            style={styles.skipBtn}
            onPress={() => {
              skipOnboarding();
              router.replace('/(tabs)');
            }}
          >
            <Text style={styles.skipText}>
              {t('மாதிரி பார்க்க →', 'Explore sample →')}
            </Text>
          </Pressable>
        </View>

        <Animated.View style={[styles.hero, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Image
            source={
              getCachedResourceUri('vinnoli-icon')
                ? { uri: getCachedResourceUri('vinnoli-icon')! }
                : require('../assets/images/icon.png')
            }
            style={styles.logoImg}
          />
          <Text style={styles.title}>
            {t('விண்ணொளிக்கு வரவேற்கிறோம்', 'Welcome to Vinnoli')}
          </Text>
          <Text style={styles.subtitle}>
            {t(
              'உங்கள் பெயர், பிறந்த தேதி, நேரம் மற்றும் ஊரைத் தேர்ந்தெடுத்து ஜாதகத்தைச் சேமிக்கவும்.',
              'Enter your name, birth date, time, and place to cast & save your personal Vedic chart.'
            )}
          </Text>
          <View style={styles.feats}>
            {[['🪐', t('ஜாதகம்', 'Chart')], ['🗓️', t('பஞ்சாங்கம்', 'Panchangam')], ['💍', t('பொருத்தம்', 'Porutham')]].map(([e, l]) => (
              <View key={l} style={styles.feat}>
                <Text style={styles.featText}>{e} {l}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
        </LinearGradient>

        <Reveal delay={220} distance={22} duration={480}>
        <Card style={styles.card}>
          <Text style={[styles.formTitle, { color: theme.textPrimary }]}>{t('பிறப்பு விவரங்கள்', 'Birth details')}</Text>
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>{t('👤 உங்கள் பெயர்', '👤 Your Name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('பெயரை உள்ளிடவும்...', 'Enter your name...')}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
            />
          </View>

          <View style={styles.row2}>
            <DatePickerField large label={t('📅 பிறந்த தேதி', '📅 Date of Birth')} value={date} onChange={setDate} />
            <TimePickerField large label={t('🕘 பிறந்த நேரம்', '🕘 Time of Birth')} value={time} onChange={setTime} />
          </View>

          <PlaceAutocomplete
            large
            label={t('📍 பிறந்த ஊர் (தட்டச்சு செய்யவும்)', '📍 Birth Place (Type to search)')}
            value={place}
            onFocusInput={scrollToPlace}
            onSelect={(p) => {
              setPlace(p);
              if (p) setErrorMsg('');
            }}
          />

          {errorMsg ? <Text style={[styles.errText, { color: theme.rose }]}>{errorMsg}</Text> : null}

          <PressScale onPress={handleSave} scaleTo={0.98} style={{ marginTop: 6 }}>
            <LinearGradient
              colors={theme.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaBtn}
            >
              <Text style={styles.ctaText}>✨ {t('என் ஜாதகத்தைச் சேமி & தொடங்கு', 'Save My Chart & Continue')}</Text>
            </LinearGradient>
          </PressScale>
          <Text style={[styles.privacy, { color: theme.textMuted }]}>🔒 {t('உங்கள் விவரங்கள் இந்தச் சாதனத்திலேயே இருக்கும்.', 'Your details stay on this device.')}</Text>
        </Card>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { gap: 18, paddingBottom: 40 },
  heroCard: { paddingHorizontal: 18, paddingBottom: 26, gap: 14, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, overflow: 'hidden' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  langWrap: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, padding: 3 },
  langBtn: { borderRadius: 99, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  langOn: { backgroundColor: '#FFF' },
  langText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  skipBtn: { minHeight: 44, justifyContent: 'center' },
  privacy: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  skipText: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700' },
  feats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
  feat: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  featText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  hero: { alignItems: 'center', marginTop: 4 },
  logoImg: {
    width: 88,
    height: 88,
    borderRadius: 24,
    marginBottom: 14,
    shadowColor: '#2F6FCB',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  title: { color: '#FFF', fontSize: 26, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { color: 'rgba(255,255,255,0.88)', fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19, paddingHorizontal: 8 },
  card: { padding: 22, gap: 20, marginHorizontal: 16 },
  formTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 15, minHeight: 56, fontSize: 16, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 12 },
  errText: { fontSize: 12, fontWeight: '600' },
  ctaBtn: {
    borderRadius: 18,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
