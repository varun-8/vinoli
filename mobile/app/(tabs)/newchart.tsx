import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { BookmarkCheck, Users } from 'lucide-react-native';
import { FamilyRelation, RELATION_LABELS, useVinnoli } from '../../src/context/AppContext';
import { AyanamsaType } from '../../src/vedic/constants';
import { DatePickerField, TimePickerField } from '../../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../../src/components/PlaceAutocomplete';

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
    router.push('/(tabs)');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.headRow}>
          <Users size={22} color={theme.accentBlue} />
          <Text style={[styles.heading, { color: theme.textPrimary }]}>
            {t('புதிய ஜாதகம் சேமி', 'Cast & Save Jathagam')}
          </Text>
        </View>

        <LinearGradient colors={theme.gradientCard} style={[styles.card, { borderColor: theme.border }]}>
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

          <Pressable onPress={handleCast} style={{ marginTop: 8 }}>
            <LinearGradient
              colors={theme.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitBtn}
            >
              <BookmarkCheck size={17} color="#FFF" />
              <Text style={styles.submitText}>{t('ஜாதகத்தைச் சேமி', 'Save Jathagam')}</Text>
            </LinearGradient>
          </Pressable>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { fontSize: 20, fontWeight: '700' },
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  relStrip: { gap: 6 },
  relChip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  field: { gap: 5 },
  label: { fontSize: 11, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontWeight: '600' },
  row2: { flexDirection: 'row', gap: 10 },
  ayanamsaRow: { flexDirection: 'row', gap: 8 },
  ayanBtn: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  submitBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
