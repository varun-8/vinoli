import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BookmarkCheck, ChevronLeft } from 'lucide-react-native';
import { FamilyRelation, RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { AyanamsaType } from '../src/vedic/constants';
import { DatePickerField, TimePickerField } from '../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal } from '../src/components/ui';

export default function NewChartScreen() {
  const { lang, theme, t, addFamilyProfile } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [relation, setRelation] = useState<FamilyRelation>('spouse');
  const [date, setDate] = useState('1996-08-22');
  const [time, setTime] = useState('09:15');
  const [ayanamsa, setAyanamsa] = useState<AyanamsaType>('lahiri');
  const [place, setPlace] = useState<PlaceOption | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const scrollToPlace = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: 210, animated: true });
    }, 180);
  };

  const handleCast = () => {
    if (!place) {
      setErrorMsg(t('பிறந்த ஊரைப் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.', 'Please select a birth place from the dropdown.'));
      return;
    }
    setErrorMsg('');
    addFamilyProfile(
      {
        name: name.trim() || (lang === 'ta' ? RELATION_LABELS[relation].ta : RELATION_LABELS[relation].en),
        gender: relation === 'mother' ? 'female' : relation === 'father' ? 'male' : 'other',
        date,
        time,
        place: place.label,
        lat: place.lat,
        lng: place.lng,
        timezone: place.timezone,
        ayanamsa,
      },
      relation,
      true
    );
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={22} color={theme.accentBlue} />
          <Text style={[styles.backText, { color: theme.accentBlue }]}>{t('முகப்பு', 'Home')}</Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          {t('புதிய ஜாதகம் சேமி', 'Save Jathagam')}
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Reveal>
        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textMuted }]}>{t('உறவு முறை', 'Relationship')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relStrip}>
            {(Object.keys(RELATION_LABELS) as FamilyRelation[]).map((rel) => {
              const active = relation === rel;
              return (
                <Pressable
                  key={rel}
                  onPress={() => setRelation(rel)}
                  style={[
                    styles.relChip,
                    {
                      backgroundColor: active ? theme.accentBlueSoft : theme.bgSubtle,
                      borderColor: active ? theme.accentBlue : theme.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? theme.accentBlue : theme.textPrimary, fontSize: 12, fontWeight: '700' }}>
                    {lang === 'ta' ? RELATION_LABELS[rel].ta : RELATION_LABELS[rel].en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>{t('பெயர்', 'Name')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('பெயரை உள்ளிடவும்...', 'Enter name...')}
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

          <Text style={[styles.label, { color: theme.textMuted }]}>{t('அயனாம்சம்', 'Ayanamsa')}</Text>
          <View style={styles.ayanamsaRow}>
            {(
              [
                { id: 'lahiri', ta: 'லஹிரி', en: 'Lahiri' },
                { id: 'kp', ta: 'கே.பி', en: 'KP' },
                { id: 'raman', ta: 'ராமன்', en: 'Raman' },
              ] as const
            ).map((a) => (
              <Pressable
                key={a.id}
                onPress={() => setAyanamsa(a.id)}
                style={[
                  styles.ayanBtn,
                  {
                    backgroundColor: ayanamsa === a.id ? theme.accentBlueSoft : theme.bgSubtle,
                    borderColor: ayanamsa === a.id ? theme.accentBlue : theme.border,
                  },
                ]}
              >
                <Text style={{ color: ayanamsa === a.id ? theme.accentBlue : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                  {t(a.ta, a.en)}
                </Text>
              </Pressable>
            ))}
          </View>

          {errorMsg ? <Text style={{ color: theme.rose, fontSize: 12, fontWeight: '600' }}>{errorMsg}</Text> : null}

          <PressScale
            onPress={handleCast}
            scaleTo={0.98}
            style={[styles.submitBtn, { backgroundColor: theme.accentBlue, shadowColor: theme.accentBlue }]}
          >
            <BookmarkCheck size={17} color="#FFF" />
            <Text style={styles.submitText}>{t('ஜாதகத்தைச் சேமி', 'Save Jathagam')}</Text>
          </PressScale>
        </Card>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 64 },
  backText: { fontSize: 15, fontWeight: '600' },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { padding: 16, gap: 13 },
  relStrip: { gap: 6 },
  relChip: { borderWidth: 0.5, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  field: { gap: 5 },
  label: { fontSize: 11, fontWeight: '700' },
  input: { borderWidth: 0.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  ayanamsaRow: { flexDirection: 'row', gap: 8 },
  ayanBtn: { flex: 1, borderWidth: 0.5, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  submitBtn: {
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 15,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
