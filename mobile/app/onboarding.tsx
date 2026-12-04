import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { DatePickerField, TimePickerField } from '../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal } from '../src/components/ui';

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
      style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setLang(lang === 'ta' ? 'en' : 'ta')}
            style={[styles.langBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
          >
            <Text style={[styles.langText, { color: theme.textPrimary }]}>
              {lang === 'ta' ? 'EN' : 'தமிழ்'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => {
              skipOnboarding();
              router.replace('/(tabs)');
            }}
          >
            <Text style={[styles.skipText, { color: theme.textMuted }]}>
              {t('மாதிரி பார்க்க →', 'Explore sample →')}
            </Text>
          </Pressable>
        </View>

        <Animated.View style={[styles.hero, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Image source={require('../assets/images/vinnoli-icon.jpg')} style={styles.logoImg} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {t('விண்ணொளிக்கு வரவேற்கிறோம்', 'Welcome to Vinnoli')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {t(
              'உங்கள் பெயர், பிறந்த தேதி, நேரம் மற்றும் ஊரைத் தேர்ந்தெடுத்து ஜாதகத்தைச் சேமிக்கவும்.',
              'Enter your name, birth date, time, and place to cast & save your personal Vedic chart.'
            )}
          </Text>
        </Animated.View>

        <Reveal delay={220} distance={22} duration={480}>
        <Card style={styles.card}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>{t('உங்கள் பெயர்', 'Your Name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('பெயரை உள்ளிடவும்...', 'Enter your name...')}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
            />
          </View>

          <View style={styles.row2}>
            <DatePickerField label={t('பிறந்த தேதி (Calendar)', 'Date of Birth')} value={date} onChange={setDate} />
            <TimePickerField label={t('பிறந்த நேரம் (Clock)', 'Time of Birth')} value={time} onChange={setTime} />
          </View>

          <PlaceAutocomplete
            label={t('பிறந்த ஊர் (தட்டச்சு செய்யவும்)', 'Birth Place (Type to search)')}
            value={place}
            onFocusInput={scrollToPlace}
            onSelect={(p) => {
              setPlace(p);
              if (p) setErrorMsg('');
            }}
          />

          {errorMsg ? <Text style={[styles.errText, { color: theme.rose }]}>{errorMsg}</Text> : null}

          <PressScale onPress={handleSave} scaleTo={0.98} style={{ marginTop: 8 }}>
            <LinearGradient
              colors={theme.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaBtn}
            >
              <Sparkles size={17} color="#FFF" />
              <Text style={styles.ctaText}>{t('என் ஜாதகத்தைச் சேமி & தொடங்கு', 'Save My Chart & Continue')}</Text>
            </LinearGradient>
          </PressScale>
        </Card>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 18, gap: 18, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  langBtn: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6 },
  langText: { fontSize: 12, fontWeight: '700' },
  skipText: { fontSize: 13, fontWeight: '600' },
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
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19, paddingHorizontal: 8 },
  card: { padding: 18, gap: 14 },
  field: { gap: 5 },
  label: { fontSize: 11, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  errText: { fontSize: 12, fontWeight: '600' },
  ctaBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
