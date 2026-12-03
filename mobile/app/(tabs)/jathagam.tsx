import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  CalendarDays,
  Clock,
  Compass,
  Globe2,
  Grid,
  Hourglass,
  Landmark,
  MapPin,
  Moon,
  Plus,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../../src/context/AppContext';
import { Card, PressScale, Reveal, ScreenTitle, SectionLabel } from '../../src/components/ui';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

function Badge({ icon: Icon, color }: { icon: IconType; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <Icon size={17} color={color} strokeWidth={2.2} />
    </View>
  );
}

export default function JathagamScreen() {
  const { theme, t, lang, activeInput, chart, savedProfiles, selectProfile, deleteProfile } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const confirmDelete = () => {
    if (savedProfiles.length <= 1) {
      Alert.alert(t('நீக்க முடியாது', 'Cannot delete'), t('குறைந்தது ஒரு ஜாதகம் தேவை', 'At least one chart is required'));
      return;
    }
    Alert.alert(t('ஜாதகத்தை நீக்கவா?', 'Delete this chart?'), activeInput.name, [
      { text: t('வேண்டாம்', 'Cancel'), style: 'cancel' },
      { text: t('நீக்கு', 'Delete'), style: 'destructive', onPress: () => deleteProfile(activeInput.id) },
    ]);
  };

  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const facts: { icon: IconType; label: string; value: string }[] = [
    { icon: Moon, label: t('ராசி', 'Rasi'), value: L(chart.moonSign.ta, chart.moonSign.en) },
    { icon: Sparkles, label: t('லக்னம்', 'Lagna'), value: L(chart.ascendant.ta, chart.ascendant.en) },
    { icon: Star, label: t('நட்சத்திரம்', 'Star'), value: L(chart.nakshatra.ta, chart.nakshatra.en) },
  ];
  const actions: { icon: IconType; ta: string; en: string; subTa: string; subEn: string; route: string; color: string }[] = [
    { icon: Grid, ta: 'கட்டம்', en: 'Kattam', subTa: 'ராசி & நவாம்சம்', subEn: 'Rasi & Navamsa', route: '/charts', color: theme.accentBlue },
    { icon: Compass, ta: 'பலகை', en: 'Palagai', subTa: 'கிரகங்களைத் தொடு', subEn: 'Tap planets', route: '/canvas', color: theme.gold },
    { icon: Landmark, ta: 'பரிகாரம்', en: 'Parigaram', subTa: 'ஆலயங்கள்', subEn: 'Temples', route: '/temples', color: theme.rose },
  ];

  const details: { icon: IconType; color: string; label: string; value: string }[] = [
    { icon: CalendarDays, color: theme.accentBlue, label: t('பிறந்த தேதி', 'Date of birth'), value: activeInput.date },
    { icon: Clock, color: theme.gold, label: t('பிறந்த நேரம்', 'Time of birth'), value: activeInput.time },
    { icon: MapPin, color: theme.rose, label: t('பிறந்த ஊர்', 'Birth place'), value: activeInput.place },
    {
      icon: Hourglass,
      color: theme.green,
      label: t('தற்போதைய தசை / புத்தி', 'Current Dasha / Bhukti'),
      value: L(
        `${chart.dasha.currentMahadasha.lordTa} / ${chart.dasha.currentBhukti.lordTa}`,
        `${chart.dasha.currentMahadasha.lordEn} / ${chart.dasha.currentBhukti.lordEn}`
      ),
    },
    {
      icon: Globe2,
      color: theme.indigo,
      label: t('அயனாம்சம்', 'Ayanamsa'),
      value: (activeInput.ayanamsa || 'lahiri').toUpperCase(),
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 64 + Math.max(insets.bottom, 12) + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenTitle
          title={t('என் ஜாதகம்', 'My Jathagam')}
          subtitle={t(`${savedProfiles.length} சேமித்த ஜாதகங்கள்`, `${savedProfiles.length} saved charts`)}
          right={
            <PressScale onPress={() => router.push('/newchart' as Href)} scaleTo={0.92}>
              <LinearGradient colors={theme.gradientPrimary} style={styles.addFab}>
                <Plus size={20} color="#FFF" strokeWidth={2.8} />
              </LinearGradient>
            </PressScale>
          }
        />

        {/* Profile switcher */}
        <Reveal delay={40}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.switcher}
            style={{ marginHorizontal: -16 }}
          >
            {savedProfiles.map((p) => {
              const active = p.id === activeInput.id;
              return (
                <Pressable key={p.id} onPress={() => selectProfile(p)} style={styles.switchItem}>
                  <View style={[styles.ring, { borderColor: active ? theme.accentBlue : 'transparent' }]}>
                    <View style={[styles.switchAvatar, { backgroundColor: active ? theme.accentBlue : theme.bgSubtle }]}>
                      <Text style={[styles.switchInitial, { color: active ? '#FFF' : theme.textPrimary }]}>
                        {p.name.trim().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.switchName, { color: active ? theme.textPrimary : theme.textMuted, fontWeight: active ? '800' : '600' }]}
                    numberOfLines={1}
                  >
                    {p.name.split(' ')[0]}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/newchart' as Href)} style={styles.switchItem}>
              <View style={[styles.ring, { borderColor: 'transparent' }]}>
                <View style={[styles.switchAvatar, { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.textMuted }]}>
                  <Plus size={20} color={theme.textMuted} />
                </View>
              </View>
              <Text style={[styles.switchName, { color: theme.textMuted }]}>{t('புதிது', 'Add')}</Text>
            </Pressable>
          </ScrollView>
        </Reveal>

        {/* Active chart hero */}
        <Reveal key={activeInput.id} delay={60} distance={14}>
          <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <Text pointerEvents="none" style={styles.watermark}>
              {activeInput.name.trim().charAt(0)}
            </Text>
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <View style={styles.heroTag}>
                  <Text style={styles.heroTagText}>{L(rel.ta, rel.en)}</Text>
                </View>
                <Text style={styles.heroName} numberOfLines={2}>
                  {activeInput.name}
                </Text>
              </View>
            </View>

            <View style={styles.factRow}>
              {facts.map((f) => (
                <View key={f.label} style={styles.fact}>
                  <f.icon size={15} color="rgba(255,255,255,0.85)" />
                  <Text style={styles.factLabel}>{f.label}</Text>
                  <Text style={styles.factValue} numberOfLines={1} adjustsFontSizeToFit>
                    {f.value}
                  </Text>
                </View>
              ))}
            </View>

          </LinearGradient>
        </Reveal>

        {/* Quick tools */}
        <Reveal key={`a-${activeInput.id}`} delay={80} distance={12}>
          <View style={styles.toolRow}>
            {actions.map((a) => (
              <View key={a.route} style={styles.toolCell}>
                <PressScale onPress={() => router.push(a.route as Href)} scaleTo={0.95}>
                  <Card style={styles.tool}>
                    <View style={[styles.toolIcon, { backgroundColor: a.color + '22' }]}>
                      <a.icon size={22} color={a.color} strokeWidth={2.1} />
                    </View>
                    <Text style={[styles.toolTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                      {L(a.ta, a.en)}
                    </Text>
                    <Text style={[styles.toolSub, { color: theme.textMuted }]} numberOfLines={2}>
                      {L(a.subTa, a.subEn)}
                    </Text>
                  </Card>
                </PressScale>
              </View>
            ))}
          </View>
        </Reveal>

        {/* Details */}
        <SectionLabel>{t('பிறப்பு விவரங்கள்', 'BIRTH DETAILS')}</SectionLabel>
        <Reveal key={`d-${activeInput.id}`} delay={100} distance={12}>
          <Card style={{ overflow: 'hidden' }}>
            {details.map((d, i) => (
              <View
                key={d.label}
                style={[
                  styles.detailRow,
                  { borderBottomColor: theme.border, borderBottomWidth: i === details.length - 1 ? 0 : StyleSheet.hairlineWidth },
                ]}
              >
                <Badge icon={d.icon} color={d.color} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{d.label}</Text>
                  <Text style={[styles.detailValue, { color: theme.textPrimary }]}>{d.value}</Text>
                </View>
              </View>
            ))}
          </Card>
        </Reveal>

        {savedProfiles.length > 1 ? (
          <Pressable onPress={confirmDelete} style={[styles.delBtn, { borderColor: theme.rose + '66' }]}>
            <Trash2 size={15} color={theme.rose} />
            <Text style={[styles.delText, { color: theme.rose }]}>{t('இந்த ஜாதகத்தை நீக்கு', 'Delete this chart')}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 16 },
  addFab: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  switcher: { paddingHorizontal: 16, gap: 14 },
  switchItem: { alignItems: 'center', gap: 6, width: 62 },
  ring: { width: 62, height: 62, borderRadius: 31, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  switchAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  switchInitial: { fontSize: 20, fontWeight: '800' },
  switchName: { fontSize: 12, maxWidth: 62, textAlign: 'center' },
  hero: { borderRadius: 28, padding: 18, gap: 16, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -4, top: -22, fontSize: 150, fontWeight: '800', color: 'rgba(255,255,255,0.08)' },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 3 },
  heroTagText: { color: '#FFF', fontSize: 11.5, fontWeight: '800' },
  heroName: { color: '#FFF', fontSize: 26, fontWeight: '800', letterSpacing: -0.5, marginTop: 8 },
  factRow: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 11, gap: 4 },
  factLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '700' },
  factValue: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  toolRow: { flexDirection: 'row', gap: 10 },
  toolCell: { flex: 1 },
  tool: { padding: 12, alignItems: 'center', gap: 6, minHeight: 124 },
  toolIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  toolSub: { fontSize: 11, fontWeight: '500', textAlign: 'center', lineHeight: 15 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontSize: 11.5, fontWeight: '700' },
  detailValue: { fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  delBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingVertical: 13 },
  delText: { fontSize: 13, fontWeight: '800' },
});
