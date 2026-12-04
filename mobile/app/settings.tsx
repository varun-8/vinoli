import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { Href, useRouter } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, Star } from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented } from '../src/components/ui';
import { AYANAMSA_OPTIONS } from '../src/services/ayanamsa';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { ensureResourcesInstalled, getResourceStatus, InstalledResourceState } from '../src/services/resources';

function Row({ emoji, title, sub, right, value, onPress }: { emoji: string; title: string; sub?: string; right?: React.ReactNode; value?: string; onPress?: () => void }) {
  const { theme } = useVinnoli();
  const body = (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: theme.bgSubtle }]}>
        <Text style={styles.badgeEmoji}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{title}</Text>
        {sub ? (
          <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={2}>
            {sub}
          </Text>
        ) : null}
      </View>
      {value ? (
        <View style={[styles.valuePill, { backgroundColor: theme.bgSubtle }]}>
          <Text style={[styles.valueTxt, { color: theme.textPrimary }]} numberOfLines={1}>
            {value}
          </Text>
        </View>
      ) : null}
      {right ?? (onPress ? <ChevronRight size={18} color={theme.textMuted} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button">
      {body}
    </Pressable>
  ) : (
    body
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.groupHead}>
        <View style={[styles.groupBar, { backgroundColor: theme.accentBlue }]} />
        <Text style={[styles.group, { color: theme.textMuted }]}>{label}</Text>
      </View>
      <Card style={{ overflow: 'hidden' }}>{children}</Card>
    </View>
  );
}

const Divider = () => {
  const { theme } = useVinnoli();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 66 }} />;
};

/** App settings: appearance, language, location, charts and about. */
export default function SettingsScreen() {
  const { theme, t, lang, setLang, dark, toggleDark, location, openLocationPicker, activeInput, chart, savedProfiles, ayanamsa, setAyanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const [resState, setResState] = useState<InstalledResourceState | null>(null);
  const [syncingRes, setSyncingRes] = useState(false);

  useEffect(() => {
    void getResourceStatus().then(setResState);
  }, []);

  const refreshResources = async () => {
    if (syncingRes) return;
    setSyncingRes(true);
    await ensureResourcesInstalled(undefined, true);
    setResState(await getResourceStatus());
    setSyncingRes(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்செல்', 'Back')} style={[styles.barBtn, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
          <ChevronLeft size={22} color={theme.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{t('அமைப்புகள்', 'Settings')}</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) + 32 }]} showsVerticalScrollIndicator={false}>
        <Reveal>
          <PressScale onPress={() => router.push('/jathagam-detail' as Href)} scaleTo={0.985} accessibilityRole="button">
            <LinearGradient colors={skyColors('Sa')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.profile}>
              <SkyCardBackground planet="Sa" />
              <View style={styles.pTop}>
                <View style={styles.avatar}>
                  <Text style={styles.initial}>{(activeInput.name || '?').trim().charAt(0).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pLabel}>{t('செயலில் உள்ள ஜாதகம்', 'ACTIVE CHART')}</Text>
                  <Text style={styles.pName} numberOfLines={1}>
                    {activeInput.name}
                  </Text>
                  <Text style={styles.pMeta} numberOfLines={1}>
                    {L(rel.ta, rel.en)} · {activeInput.date}
                  </Text>
                </View>
                <ChevronRight size={20} color="#FFF" />
              </View>
              <View style={styles.pChips}>
                {[
                  { k: `🌙 ${t('ராசி', 'Rasi')}`, v: L(chart.moonSign.ta, chart.moonSign.en) },
                  { k: `✨ ${t('லக்னம்', 'Lagna')}`, v: L(chart.ascendant.ta, chart.ascendant.en) },
                  { k: `⭐ ${t('நட்சத்திரம்', 'Star')}`, v: L(chart.nakshatra.ta, chart.nakshatra.en) },
                ].map((c) => (
                  <View key={c.k} style={styles.pChip}>
                    <Text style={styles.pChipK}>{c.k}</Text>
                    <Text style={styles.pChipV} numberOfLines={1} adjustsFontSizeToFit>
                      {c.v}
                    </Text>
                  </View>
                ))}
              </View>
            </LinearGradient>
          </PressScale>
        </Reveal>

        <Reveal delay={50}>
          <Group label={t('தோற்றம் & மொழி', 'APPEARANCE & LANGUAGE')}>
            <Row
              emoji="🌙"
              title={t('இருள் தோற்றம்', 'Dark mode')}
              sub={t('கண்களுக்கு இதமான இருள் நிறம்', 'Easier on the eyes at night')}
              right={<Switch value={dark} onValueChange={toggleDark} trackColor={{ true: theme.accentBlue, false: theme.bgSubtle }} />}
            />
            <Divider />
            <View style={styles.langRow}>
              <View style={[styles.badge, { backgroundColor: theme.bgSubtle }]}>
                <Text style={styles.badgeEmoji}>🌐</Text>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{t('மொழி', 'Language')}</Text>
                <Segmented<'ta' | 'en'>
                  value={lang}
                  onChange={setLang}
                  options={[
                    { id: 'ta', label: 'தமிழ்' },
                    { id: 'en', label: 'English' },
                  ]}
                />
              </View>
            </View>
          </Group>
        </Reveal>

        <Reveal delay={90}>
          <Group label={t('இடம்', 'LOCATION')}>
            <Row
              emoji="📍"
              title={t('தற்போதைய இடம்', 'Current location')}
              sub={`${location.label} · ${location.timezone}`}
              onPress={openLocationPicker}
            />
          </Group>
          <Text style={[styles.note, { color: theme.textMuted }]}>{t('பஞ்சாங்கம், நாட்காட்டி, முகூர்த்தம் இந்த இடத்தைப் பயன்படுத்தும்.', 'Panchangam, calendar and muhurtham use this location.')}</Text>
        </Reveal>

        <Reveal delay={130}>
          <Group label={t('ஜாதகங்கள்', 'CHARTS')}>
            <Row
              emoji="👥"
              title={t('என் ஜாதகங்கள்', 'My charts')}
              sub={t(`${savedProfiles.length} சேமிக்கப்பட்டவை`, `${savedProfiles.length} saved on this device`)}
              onPress={() => router.push('/(tabs)/jathagam' as Href)}
            />
            <Divider />
            <Row emoji="➕" title={t('புதிய ஜாதகம்', 'Add a new chart')} sub={t('பெயர், தேதி, நேரம், ஊர்', 'Name, date, time and place')} onPress={() => router.push('/newchart' as Href)} />
          </Group>
        </Reveal>

        <Reveal delay={170} style={{ gap: 10 }}>
          <View style={styles.groupHead}>
            <View style={[styles.groupBar, { backgroundColor: theme.accentBlue }]} />
            <Text style={[styles.group, { color: theme.textMuted }]}>{t('கணக்கீட்டு முறை (அயனாம்சம்)', 'CALCULATION METHOD (AYANAMSA)')}</Text>
          </View>
          <View style={{ gap: 10 }}>
            {AYANAMSA_OPTIONS.map((o) => {
              const on = ayanamsa === o.id;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => setAyanamsa(o.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[styles.opt, { backgroundColor: on ? theme.accentBlueSoft : theme.bgSurface, borderColor: on ? theme.accentBlue : theme.border, borderWidth: on ? 1.5 : 1 }]}
                >
                  <View style={[styles.radio, { borderColor: on ? theme.accentBlue : theme.border, backgroundColor: on ? theme.accentBlue : 'transparent' }]}>
                    {on ? <Check size={13} color="#FFF" strokeWidth={3.4} /> : null}
                  </View>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{t(o.ta, o.en)}</Text>
                    {o.tamilNadu || o.popular ? (
                      <View style={styles.tags}>
                        {o.tamilNadu ? (
                          <View style={[styles.tag, { backgroundColor: theme.greenSoft }]}>
                            <Check size={11} color={theme.green} strokeWidth={3.2} />
                            <Text style={{ color: theme.green, fontSize: 11, fontWeight: '800' }}>{t('தமிழ்நாடு · பரிந்துரைக்கப்பட்டது', 'Tamil Nadu · Recommended')}</Text>
                          </View>
                        ) : null}
                        {o.popular ? (
                          <View style={[styles.tag, { backgroundColor: theme.amberSoft }]}>
                            <Star size={11} color={theme.amber} fill={theme.amber} />
                            <Text style={{ color: theme.amber, fontSize: 11, fontWeight: '800' }}>{t('பிரபலம்', 'Popular')}</Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                    <Text style={[styles.rowSub, { color: theme.textMuted }]}>{t(o.descTa, o.descEn)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.note, { color: theme.textMuted }]}>
            {t(
              'இது ஜாதகம், பொருத்தம் ஆகியவற்றுக்குப் பொருந்தும். நாட்காட்டி & பஞ்சாங்கம் எப்போதும் லஹிரி (திருக்கணிதம்) முறையில் கணிக்கப்படும். தமிழ்நாட்டில் இயல்பு: லஹிரி.',
              'Applies to Jathagam and Porutham. The calendar and almanac always use Lahiri (Thirukanitha). Default for Tamil Nadu: Lahiri.'
            )}
          </Text>
          <Group label={t('பயன்படுத்தும் முறைகள்', 'METHODS IN USE')}>
            <Row emoji="💍" title={t('பொருத்தம்', 'Porutham')} sub={t('ரஜ்ஜு & வேதை கட்டாயம்', 'Rajju & Vedhai mandatory')} value={t('தமிழ் 10', 'Tamil 10')} />
            <Divider />
            <Row emoji="🧮" title={t('பாவ முறை', 'House system')} value={t('முழு ராசி', 'Whole-sign')} />
            <Divider />
            <Row emoji="📜" title={t('பஞ்சாங்கம்', 'Almanac')} value={t('லஹிரி · திருக்கணிதம்', 'Lahiri · Thirukanitha')} />
          </Group>
        </Reveal>

        <Reveal delay={230}>
          <Group label={t('பற்றி', 'ABOUT')}>
            <View style={styles.about}>
              <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
                <Text style={styles.logoTxt}>வி</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary, fontSize: 17 }]}>{t('விண்ணொளி', 'Vinnoli')}</Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>{t('தமிழ் ஜோதிடம் & பஞ்சாங்கம்', 'Tamil astrology & almanac')}</Text>
              </View>
              <View style={[styles.valuePill, { backgroundColor: theme.bgSubtle }]}>
                <Text style={[styles.valueTxt, { color: theme.textPrimary }]}>v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
              </View>
            </View>
            <Divider />
            <Row
              emoji="📦"
              title={t('கூடுதல் வளங்கள்', 'Downloaded Resources')}
              sub={
                syncingRes
                  ? t('பதிவிறக்குகிறது…', 'Downloading resources…')
                  : resState
                    ? t(
                        `நிறுவப்பட்டது · v${resState.version} (${Math.round(resState.totalBytes / 1024)} KB)`,
                        `Installed · v${resState.version} (${Math.round(resState.totalBytes / 1024)} KB)`,
                      )
                    : t('நிறுவிய பின் பதிவிறக்கப்படும் (தட்டவும்)', 'Downloads after install (tap to sync)')
              }
              value={syncingRes ? '…' : resState ? t('தயார்', 'Ready') : t('ஒத்திசை', 'Sync')}
              onPress={refreshResources}
            />
          </Group>
          <Text style={[styles.note, { color: theme.textMuted }]}>
            {t('ஜோதிடக் கணிப்புகள் பாரம்பரிய முறைப்படி வழிகாட்டுதலுக்காக மட்டுமே; முக்கிய முடிவுகளுக்கு அனுபவமுள்ள ஜோதிடரை அணுகவும். உங்கள் தரவு இந்தச் சாதனத்திலேயே இருக்கும்.', 'Predictions follow traditional methods and are for guidance only; consult an experienced astrologer for major decisions. Your data stays on this device.')}
          </Text>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  barBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  container: { padding: 16, gap: 18 },
  profile: { borderRadius: 28, padding: 18, gap: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,233,168,0.22)' },
  pTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pChips: { flexDirection: 'row', gap: 8 },
  pChip: { flex: 1, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, gap: 1 },
  pChipK: { color: 'rgba(255,255,255,0.65)', fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  pChipV: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  groupBar: { width: 3, height: 13, borderRadius: 2 },
  valuePill: { borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5, maxWidth: 150 },
  valueTxt: { fontSize: 12, fontWeight: '800' },
  about: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  logo: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  logoTxt: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  pLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  pName: { color: '#FFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  pMeta: { color: 'rgba(255,255,255,0.82)', fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  group: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 13, minHeight: 60 },
  opt: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 14, paddingVertical: 14, borderRadius: 20 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 12 },
  badge: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  badgeEmoji: { fontSize: 19 },
  rowTitle: { fontSize: 15, fontWeight: '800' },
  rowSub: { fontSize: 12, lineHeight: 17, marginTop: 1 },
  note: { fontSize: 11.5, lineHeight: 17, paddingHorizontal: 6, marginTop: 8 },
});
