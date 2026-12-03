import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BookmarkCheck, ChevronLeft, PencilLine, RotateCcw } from 'lucide-react-native';
import { FamilyRelation, RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { AyanamsaType } from '../src/vedic/constants';
import { DatePickerField, TimePickerField } from '../src/components/DateTimePickerField';
import { PlaceAutocomplete, PlaceOption } from '../src/components/PlaceAutocomplete';
import { Card, PressScale, Reveal, Segmented, StateView } from '../src/components/ui';
import { ConfirmSheet } from '../src/components/ConfirmSheet';

type Gender = 'male' | 'female' | 'other';

const guessGender = (r: FamilyRelation): Gender => (r === 'mother' ? 'female' : r === 'father' ? 'male' : 'other');

function Label({ children }: { children: string }) {
  const { theme } = useVinnoli();
  return <Text style={[styles.label, { color: theme.textMuted }]}>{children}</Text>;
}

export default function NewChartScreen() {
  const { lang, theme, t, addFamilyProfile, updateProfile, savedProfiles } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const editing = editId ? savedProfiles.find((p) => p.id === editId) : undefined;

  const [name, setName] = useState(editing?.name ?? '');
  const [relation, setRelation] = useState<FamilyRelation>(editing?.relation ?? 'spouse');
  const [gender, setGender] = useState<Gender>((editing?.gender as Gender | undefined) ?? 'other');
  const [genderTouched, setGenderTouched] = useState(!!editing);
  const [date, setDate] = useState(editing?.date ?? '1996-08-22');
  const [time, setTime] = useState(editing?.time ?? '09:15');
  const [ayanamsa, setAyanamsa] = useState<AyanamsaType>((editing?.ayanamsa as AyanamsaType) ?? 'lahiri');
  const [place, setPlace] = useState<PlaceOption | null>(
    editing ? { label: editing.place, lat: editing.lat, lng: editing.lng, timezone: editing.timezone } : null
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const relLabel = (r: FamilyRelation) => (lang === 'ta' ? RELATION_LABELS[r].ta : RELATION_LABELS[r].en);
  const displayName = name.trim() || relLabel(relation);
  const placeDone = place !== null;

  const dirty =
    !!editing &&
    (name.trim() !== editing.name ||
      relation !== editing.relation ||
      gender !== (editing.gender ?? 'other') ||
      date !== editing.date ||
      time !== editing.time ||
      place?.label !== editing.place ||
      ayanamsa !== (editing.ayanamsa ?? 'lahiri'));

  const pickRelation = (r: FamilyRelation) => {
    setRelation(r);
    if (!genderTouched) setGender(guessGender(r));
  };

  const reset = () => {
    if (!editing) return;
    setName(editing.name);
    setRelation(editing.relation);
    setGender((editing.gender as Gender | undefined) ?? 'other');
    setDate(editing.date);
    setTime(editing.time);
    setAyanamsa((editing.ayanamsa as AyanamsaType) ?? 'lahiri');
    setPlace({ label: editing.place, lat: editing.lat, lng: editing.lng, timezone: editing.timezone });
    setErrorMsg('');
  };
  const goBack = () => (dirty ? setDiscardOpen(true) : router.back());

  const scrollToPlace = () => setTimeout(() => scrollRef.current?.scrollTo({ y: 460, animated: true }), 180);

  const save = () => {
    if (editing && !dirty) return;
    if (!place) {
      setErrorMsg(t('பிறந்த ஊரைப் பட்டியலில் இருந்து தேர்ந்தெடுக்கவும்.', 'Please select a birth place from the dropdown.'));
      return;
    }
    setErrorMsg('');
    const input = {
      name: displayName,
      gender,
      date,
      time,
      place: place.label,
      lat: place.lat,
      lng: place.lng,
      timezone: place.timezone,
      ayanamsa,
    };
    if (editing) updateProfile(editing.id, input, relation);
    else addFamilyProfile(input, relation, true);
    router.replace('/(tabs)');
  };

  const canSave = placeDone && (!editing || dirty);
  const title = editing ? t('ஜாதகத்தைத் திருத்து', 'Edit Jathagam') : t('புதிய ஜாதகம்', 'New Jathagam');

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 130 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Compact header */}
        <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <View style={styles.nav}>
            <Pressable onPress={goBack} style={styles.circle} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
              <ChevronLeft size={22} color="#FFF" />
            </Pressable>
            <Text style={styles.navTitle}>{title}</Text>
            {editing && dirty ? (
              <Pressable onPress={reset} style={styles.circle} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('மீட்டமை', 'Reset')}>
                <RotateCcw size={18} color="#FFF" />
              </Pressable>
            ) : (
              <View style={{ width: 44 }} />
            )}
          </View>

          <View style={styles.preview}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.previewName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.previewMeta} numberOfLines={1}>
                {date} · {time}
                {place ? ` · ${place.label.split(',')[0]}` : ''}
              </Text>
            </View>
            {editing && dirty ? (
              <View style={styles.editTag}>
                <PencilLine size={12} color="#FFF" />
                <Text style={styles.editTagText}>{t('மாற்றம்', 'Edited')}</Text>
              </View>
            ) : null}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Who */}
          <Reveal delay={30}>
            <Card style={styles.card}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('பெயர்', 'Name')}
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
              />
              <View style={styles.chips}>
                {(Object.keys(RELATION_LABELS) as FamilyRelation[]).map((r) => {
                  const active = relation === r;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => pickRelation(r)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.chip, { backgroundColor: active ? theme.accentBlue : theme.bgSubtle, borderColor: active ? theme.accentBlue : theme.border }]}
                    >
                      <Text style={{ color: active ? '#FFF' : theme.textPrimary, fontSize: 13, fontWeight: '700' }}>{relLabel(r)}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Label>{t('பாலினம்', 'GENDER')}</Label>
              <Segmented
                options={[
                  { id: 'male', label: t('ஆண்', 'Male') },
                  { id: 'female', label: t('பெண்', 'Female') },
                  { id: 'other', label: t('பிற', 'Other') },
                ]}
                value={gender}
                onChange={(g) => {
                  setGender(g);
                  setGenderTouched(true);
                }}
              />
            </Card>
          </Reveal>

          {/* Birth */}
          <Reveal delay={70} style={{ zIndex: 30 }}>
            <Card style={styles.card}>
              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <DatePickerField label={t('தேதி', 'Date')} value={date} onChange={setDate} />
                </View>
                <View style={{ flex: 1 }}>
                  <TimePickerField label={t('நேரம்', 'Time')} value={time} onChange={setTime} />
                </View>
              </View>
              <PlaceAutocomplete
                label={t('பிறந்த ஊர்', 'Birth place')}
                value={place}
                onFocusInput={scrollToPlace}
                onSelect={(p) => {
                  setPlace(p);
                  if (p) setErrorMsg('');
                }}
              />
            </Card>
          </Reveal>

          {/* Method */}
          <Reveal delay={110} style={{ zIndex: 1 }}>
            <Card style={styles.card}>
              <Label>{t('அயனாம்சம்', 'AYANAMSA')}</Label>
              <Segmented
                options={[
                  { id: 'lahiri', label: t('லஹிரி', 'Lahiri') },
                  { id: 'kp', label: t('கே.பி', 'KP') },
                  { id: 'raman', label: t('ராமன்', 'Raman') },
                ]}
                value={ayanamsa}
                onChange={setAyanamsa}
              />
            </Card>
          </Reveal>

          {errorMsg ? <StateView kind="error" compact message={errorMsg} /> : null}
        </View>
      </ScrollView>

      <View style={[styles.saveBar, { backgroundColor: theme.bgCanvas, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
        {editing ? (
          <Pressable onPress={goBack} style={[styles.cancelBtn, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]} accessibilityRole="button">
            <Text style={{ color: theme.textPrimary, fontSize: 15, fontWeight: '800' }}>{t('ரத்து', 'Cancel')}</Text>
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <PressScale onPress={save} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={editing ? t('சேமி', 'Save') : t('ஜாதகத்தைச் சேமி', 'Save Jathagam')}>
            <LinearGradient
              colors={theme.gradientPrimary}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.saveBtn, { opacity: canSave ? 1 : 0.5 }]}
            >
              <BookmarkCheck size={19} color="#FFF" />
              <Text style={styles.saveText}>{editing ? t('சேமி', 'Save changes') : t('ஜாதகத்தைச் சேமி', 'Save Jathagam')}</Text>
            </LinearGradient>
          </PressScale>
        </View>
      </View>

      <ConfirmSheet
        visible={discardOpen}
        tone="primary"
        icon={PencilLine}
        title={t('மாற்றங்களை நீக்கவா?', 'Discard changes?')}
        message={t('சேமிக்காத திருத்தங்கள் இழக்கப்படும்.', 'Your unsaved edits will be lost.')}
        confirmLabel={t('நீக்கு', 'Discard')}
        cancelLabel={t('தொடர்', 'Keep editing')}
        onConfirm={() => {
          setDiscardOpen(false);
          router.back();
        }}
        onCancel={() => setDiscardOpen(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { paddingHorizontal: 16, paddingBottom: 22, gap: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  circle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  navTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(0,0,0,0.16)', borderRadius: 22, padding: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFF', fontSize: 23, fontWeight: '800' },
  previewName: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  previewMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  editTag: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,196,94,0.4)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  editTagText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  body: { padding: 16, gap: 12, marginTop: 2 },
  card: { padding: 14, gap: 12 },
  label: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8, marginBottom: -4 },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, paddingHorizontal: 14, minHeight: 50, fontSize: 15.5, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 15, minHeight: 38, justifyContent: 'center' },
  row2: { flexDirection: 'row', gap: 10 },
  saveBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  cancelBtn: { minHeight: 54, borderRadius: 18, borderWidth: 1, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { minHeight: 54, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
