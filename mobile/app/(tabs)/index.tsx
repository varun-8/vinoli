import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Compass,
  HeartHandshake,
  Landmark,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, TileKey, useVinnoli } from '../../src/context/AppContext';
import { castBirthChart } from '../../src/vedic/chart';
import { PressScale, Reveal } from '../../src/components/ui';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface Tile {
  ta: string;
  en: string;
  icon: IconType;
  route: string;
  tone: TileKey;
}

// Vivid tiles with a darker "raised" bottom edge
const TILES: Tile[] = [
  { ta: 'ஜாதகம்', en: 'Jathagam', icon: Sparkles, route: '/charts', tone: 'blue' },
  { ta: 'நாட்காட்டி', en: 'Calendar', icon: CalendarDays, route: '/(tabs)/calendar', tone: 'orange' },
  { ta: 'முகூர்த்தம்', en: 'Muhurtham', icon: CalendarCheck, route: '/muhurtham', tone: 'purple' },
  { ta: 'பஞ்சாங்கம்', en: 'Almanac', icon: Calendar, route: '/(tabs)/panchangam', tone: 'green' },
  { ta: 'பொருத்தம்', en: 'Porutham', icon: HeartHandshake, route: '/(tabs)/porutham', tone: 'pink' },
  { ta: 'பலகை', en: 'Canvas', icon: Compass, route: '/canvas', tone: 'sky' },
  { ta: 'கோவில்கள்', en: 'Temples', icon: Landmark, route: '/temples', tone: 'red' },
  { ta: 'ஜாதக நூலகம்', en: 'My Charts', icon: Users, route: '/(tabs)/jathagam', tone: 'cyan' },
  { ta: 'ஆய்வு', en: 'Analysis', icon: BarChart3, route: '/(tabs)/varga', tone: 'violet' },
];

export default function HomeScreen() {
  const { lang, setLang, dark, toggleDark, theme, t, location, openLocationPicker, activeInput, savedProfiles, selectProfile } =
    useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const pad = width < 380 ? 14 : 18;
  const gap = width < 380 ? 10 : 14;
  // measure the real grid width so the 3 columns always fit exactly, whatever the screen
  const [gridW, setGridW] = useState(0);
  const tileW = Math.floor(((gridW || width - pad * 2) - gap * 2) / 3);

  // Moon / Lagna for the recent charts (computed once per list)
  const recent = useMemo(() => {
    return savedProfiles.slice(0, 6).map((p) => {
      try {
        const c = castBirthChart(p);
        return { p, moon: lang === 'ta' ? c.moonSign.ta : c.moonSign.en, lagna: lang === 'ta' ? c.ascendant.ta : c.ascendant.en };
      } catch {
        return { p, moon: '—', lagna: '—' };
      }
    });
  }, [savedProfiles, lang]);

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: pad, paddingBottom: 64 + Math.max(insets.bottom, 12) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Reveal>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.brand, { color: theme.accentBlue }]}>{t('விண்ணொளி', 'Vinnoli')}</Text>
            </View>
            <Pressable
              onPress={openLocationPicker}
              style={[styles.circleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={t('இடத்தை மாற்று', 'Change location')}
            >
              <MapPin size={16} color={theme.accentBlue} />
            </Pressable>
            <Pressable
              onPress={() => setLang(lang === 'ta' ? 'en' : 'ta')}
              style={[styles.pillBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel={t('மொழியை மாற்று', 'Switch language')}
            >
              <Text style={[styles.pillText, { color: theme.accentBlue }]}>{lang === 'ta' ? 'EN' : 'த'}</Text>
            </Pressable>
            <Pressable
              onPress={toggleDark}
              style={[styles.circleBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel={dark ? t('ஒளி நிலை', 'Switch to light mode') : t('இருள் நிலை', 'Switch to dark mode')}
            >
              {dark ? <Sun size={16} color={theme.textPrimary} /> : <Moon size={16} color={theme.textPrimary} />}
            </Pressable>
          </View>
          <Text style={[styles.locLine, { color: theme.textMuted }]} numberOfLines={1}>
            {location.label}
          </Text>
        </Reveal>

        {/* Tiles */}
        <View style={[styles.grid, { columnGap: gap, rowGap: gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
          {TILES.map((tile, i) => (
            <Reveal key={tile.en} delay={40 + i * 40} distance={14} duration={320}>
              <PressScale onPress={() => router.push(tile.route as Href)} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={t(tile.ta, tile.en)}>
                <View style={[styles.tileEdge, { width: tileW, height: tileW + 4, backgroundColor: theme.tiles[tile.tone][1] }]}>
                  <View style={[styles.tile, { backgroundColor: theme.tiles[tile.tone][0] }]}>
                    <View style={styles.tileIconBox}>
                      <tile.icon size={Math.min(38, Math.round(tileW * 0.36))} color="#FFF" strokeWidth={2.2} />
                    </View>
                    <View style={styles.tileLabelBox}>
                      <Text style={styles.tileLabel} numberOfLines={2}>
                        {t(tile.ta, tile.en)}
                      </Text>
                    </View>
                  </View>
                </View>
              </PressScale>
            </Reveal>
          ))}
        </View>

        {/* Recent charts */}
        <Reveal delay={420}>
          <View style={styles.sectionHead}>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('சமீப ஜாதகங்கள்', 'Recent charts')}</Text>
            <Pressable onPress={() => router.push('/(tabs)/jathagam' as Href)} hitSlop={12} accessibilityRole="link">
              <Text style={[styles.viewAll, { color: theme.accentBlue }]}>{t('அனைத்தும்', 'View all')}</Text>
            </Pressable>
          </View>
        </Reveal>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingHorizontal: pad }}
          style={{ marginHorizontal: -pad }}
        >
          {recent.map(({ p, moon, lagna }) => {
            const active = p.id === activeInput.id;
            const rel = RELATION_LABELS[p.relation] || RELATION_LABELS.other;
            return (
              <ProfileCard
                key={p.id}
                p={p}
                moon={moon}
                lagna={lagna}
                active={active}
                relLabel={lang === 'ta' ? rel.ta.split(' ')[0] : rel.en}
                onPress={() => selectProfile(p)}
              />
            );
          })}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

function ProfileCard({
  p,
  moon,
  lagna,
  active,
  relLabel,
  onPress,
}: {
  p: SavedProfile;
  moon: string;
  lagna: string;
  active: boolean;
  relLabel: string;
  onPress: () => void;
}) {
  const { theme, t } = useVinnoli();
  return (
    <PressScale onPress={onPress} scaleTo={0.97}>
      <View
        style={[
          styles.pCard,
          { backgroundColor: theme.bgSurface, borderColor: active ? theme.accentBlue : theme.border, borderWidth: active ? 1.5 : 1 },
        ]}
      >
        <View style={styles.pTop}>
          <View style={[styles.pBadge, { backgroundColor: active ? theme.accentBlueSoft : theme.bgSubtle }]}>
            <Text style={[styles.pBadgeText, { color: active ? theme.accentBlue : theme.textMuted }]}>
              {active ? t('செயலில்', 'Active') : relLabel}
            </Text>
          </View>
        </View>
        <Text style={[styles.pName, { color: theme.textPrimary }]} numberOfLines={1}>
          {p.name}
        </Text>
        <View style={styles.pRow}>
          <Text style={[styles.pKey, { color: theme.textMuted }]}>{t('ராசி', 'MOON')}</Text>
          <Text style={[styles.pVal, { color: theme.textPrimary }]}>{moon}</Text>
        </View>
        <View style={styles.pRow}>
          <Text style={[styles.pKey, { color: theme.textMuted }]}>{t('லக்னம்', 'LAGNA')}</Text>
          <Text style={[styles.pVal, { color: theme.textPrimary }]}>{lagna}</Text>
        </View>
        <View style={[styles.pPlace, { borderTopColor: theme.border }]}>
          <MapPin size={13} color={theme.textMuted} />
          <Text style={[styles.pPlaceText, { color: theme.textMuted }]} numberOfLines={1}>
            {p.place.split(',')[0]}
          </Text>
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { paddingTop: 12, gap: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8 },
  locLine: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  pillBtn: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 99, paddingHorizontal: 14, height: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 13, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tileEdge: { borderRadius: 24 },
  tile: { flex: 1, borderRadius: 24, marginBottom: 5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingTop: 6 },
  tileIconBox: { height: 44, alignItems: 'center', justifyContent: 'center' },
  tileLabelBox: { height: 36, alignItems: 'center', justifyContent: 'flex-start', marginTop: 4 },
  tileLabel: { color: '#FFF', fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 17 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  viewAll: { fontSize: 13, fontWeight: '700' },
  pCard: { width: 210, borderRadius: 22, padding: 16, gap: 8 },
  pTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pBadge: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  pBadgeText: { fontSize: 11, fontWeight: '700' },
  pName: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  pRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pKey: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.6 },
  pVal: { fontSize: 14, fontWeight: '700' },
  pPlace: { flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, marginTop: 4 },
  pPlaceText: { fontSize: 12, fontWeight: '500', flex: 1 },
});
