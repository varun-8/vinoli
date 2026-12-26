import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Search } from 'lucide-react-native';
import { Text, TextInput } from '../src/components/AppText';
import { NavHeader } from '../src/components/ui';
import { pageStyles } from '../src/components/pageStyles';
import { useVinnoli } from '../src/context/AppContext';

const tools: { ta: string; en: string; route: Href }[] = [
  { ta: 'நாட்காட்டி', en: 'Tamil Calendar', route: '/(tabs)/calendar' },
  { ta: 'பஞ்சாங்கம்', en: 'Panchangam', route: '/(tabs)/panchangam' },
  { ta: 'முகூர்த்தம்', en: 'Muhurtham', route: '/muhurtham' },
  { ta: 'திருமணப் பொருத்தம்', en: 'Marriage matching', route: '/(tabs)/porutham' },
  { ta: 'பலகை', en: 'Chart board', route: '/canvas' },
  { ta: 'குறிப்புகள்', en: 'Notes', route: '/notes' },
  { ta: 'திசைகாட்டி', en: 'Compass', route: '/compass' },
  { ta: 'AI கேள்வி', en: 'AI prompt', route: '/ai-prompt' },
];

const glossary = [
  ['லக்னம்', 'Lagna', 'பிறந்த நேரத்தில் கிழக்கில் உதித்த ராசி.', 'The zodiac sign rising in the east at birth.'],
  ['பாதம்', 'Pada', 'ஒரு நட்சத்திரத்தின் நான்கு பகுதிகளில் ஒன்று.', 'One of the four quarters of a nakshatra.'],
  ['திதி', 'Tithi', 'சூரியன் மற்றும் சந்திரன் இடையிலான கோண வேறுபாட்டைக் கொண்டு கணக்கிடும் சந்திர நாள்.', 'A lunar day measured by the angle between the Sun and Moon.'],
  ['நவாம்சம்', 'Navamsa', 'ஒவ்வொரு ராசியையும் ஒன்பது பகுதிகளாகப் பிரிக்கும் D9 கட்டம்.', 'The D9 chart divides each zodiac sign into nine parts.'],
  ['தசை', 'Dasha', 'ஒரு கிரகத்தின் ஆட்சிக் காலமாக ஜோதிடத்தில் கருதப்படும் காலம்.', 'A planetary period used in traditional astrology.'],
  ['அயனாம்சம்', 'Ayanamsa', 'வெப்பமண்டல மற்றும் நிராயண ராசி முறைகளுக்கு இடையிலான கோண வேறுபாடு.', 'The angular offset between tropical and sidereal zodiac positions.'],
];

export default function SearchScreen() {
  const { savedProfiles, selectProfile, theme, t } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const match = (...values: string[]) => values.some(value => value.normalize().toLowerCase().includes(query.trim().normalize().toLowerCase()));
  const profiles = query.trim() ? savedProfiles.filter(profile => match(profile.name, profile.place)) : [];
  const matchingTools = tools.filter(tool => match(tool.ta, tool.en));
  const terms = glossary.filter(term => match(...term));
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.bgCanvas }}>
      <NavHeader title={t('தேடல்', 'Search')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[pageStyles.column, { padding: 16, paddingBottom: insets.bottom + 24, gap: 12 }]}>
        <View style={[styles.field, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <Search size={20} color={theme.accentBlue} />
          <TextInput value={query} onChangeText={setQuery} autoCorrect={false} clearButtonMode="while-editing"
            placeholder={t('ஜாதகங்கள், கருவிகள், சொற்கள்', 'Charts, tools, terms')} accessibilityLabel={t('செயலியில் தேடு', 'Search Vinnoli')}
            placeholderTextColor={theme.textMuted} style={{ flex: 1, minHeight: 48, color: theme.textPrimary, fontSize: 16 }} />
        </View>
        {profiles.map(profile => (
          <Pressable key={profile.id} accessibilityRole="button" style={[styles.result, { backgroundColor: theme.bgSurface }]} onPress={() => {
            selectProfile(profile);
            router.push('/jathagam-detail');
          }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: theme.textPrimary }]}>{profile.name}</Text>
              <Text style={{ color: theme.textMuted }}>{profile.place}</Text>
            </View>
            <ChevronRight color={theme.accentBlue} size={18} />
          </Pressable>
        ))}
        {matchingTools.map(tool => (
          <Pressable key={tool.en} accessibilityRole="link" onPress={() => router.push(tool.route)} style={[styles.result, { backgroundColor: theme.bgSurface }]}>
            <Text style={[styles.name, { color: theme.textPrimary, flex: 1 }]}>{t(tool.ta, tool.en)}</Text>
            <ChevronRight color={theme.accentBlue} size={18} />
          </Pressable>
        ))}
        {terms.length > 0 && <Text accessibilityRole="header" style={[styles.name, { color: theme.accentBlue }]}>{t('ஜோதிடச் சொற்கள்', 'Astrology glossary')}</Text>}
        {terms.map(([ta, en, definitionTa, definitionEn]) => (
          <View key={en} style={[styles.definition, { backgroundColor: theme.bgSurface }]}>
            <Text style={[styles.name, { color: theme.textPrimary }]}>{t(ta, en)}</Text>
            <Text style={{ color: theme.textMuted }}>{t(definitionTa, definitionEn)}</Text>
          </View>
        ))}
        {profiles.length + terms.length + matchingTools.length === 0 && <Text style={{ color: theme.textMuted }}>{t('முடிவுகள் இல்லை', 'No results')}</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, paddingHorizontal: 14 },
  result: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  definition: { borderRadius: 16, padding: 14, gap: 4 },
  name: { fontSize: 16, fontWeight: '700' },
});
