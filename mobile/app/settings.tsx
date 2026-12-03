import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { Href, useRouter } from 'expo-router';
import { Calculator, Check, Flower2, ChevronLeft, ChevronRight, Info, Languages, MapPin, Moon, Plus, Star, Users } from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { Card, PressScale, Reveal, Segmented } from '../src/components/ui';
import { AYANAMSA_OPTIONS } from '../src/services/ayanamsa';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

function Row({ icon: Icon, color, title, sub, right, onPress }: { icon: IconType; color: string; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void }) {
  const { theme } = useVinnoli();
  const body = (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: color + '22' }]}>
        <Icon size={18} color={color} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{title}</Text>
        {sub ? (
          <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={2}>
            {sub}
          </Text>
        ) : null}
      </View>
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
      <Text style={[styles.group, { color: theme.textMuted }]}>{label}</Text>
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
  const { theme, t, lang, setLang, dark, toggleDark, location, openLocationPicker, activeInput, chart, savedProfiles, ayanamsa, setAyanamsa, physicalCompat, setPhysicalCompat } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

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
            <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.profile}>
              <View style={styles.avatar}>
                <Text style={styles.initial}>{(activeInput.name || '?').trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pLabel}>{t('செயலில் உள்ள ஜாதகம்', 'ACTIVE CHART')}</Text>
                <Text style={styles.pName} numberOfLines={1}>
                  {activeInput.name}
                </Text>
                <Text style={styles.pMeta} numberOfLines={1}>
                  {L(rel.ta, rel.en)} · {L(chart.moonSign.ta, chart.moonSign.en)} · {L(chart.ascendant.ta, chart.ascendant.en)}
                </Text>
              </View>
              <ChevronRight size={20} color="#FFF" />
            </LinearGradient>
          </PressScale>
        </Reveal>

        <Reveal delay={50}>
          <Group label={t('தோற்றம் & மொழி', 'APPEARANCE & LANGUAGE')}>
            <Row
              icon={Moon}
              color={theme.indigo}
              title={t('இருள் தோற்றம்', 'Dark mode')}
              sub={t('கண்களுக்கு இதமான இருள் நிறம்', 'Easier on the eyes at night')}
              right={<Switch value={dark} onValueChange={toggleDark} trackColor={{ true: theme.accentBlue, false: theme.bgSubtle }} />}
            />
            <Divider />
            <View style={styles.langRow}>
              <View style={[styles.badge, { backgroundColor: theme.accentBlue + '22' }]}>
                <Languages size={18} color={theme.accentBlue} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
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
              icon={MapPin}
              color={theme.rose}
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
              icon={Users}
              color={theme.green}
              title={t('என் ஜாதகங்கள்', 'My charts')}
              sub={t(`${savedProfiles.length} சேமிக்கப்பட்டவை`, `${savedProfiles.length} saved on this device`)}
              onPress={() => router.push('/(tabs)/jathagam' as Href)}
            />
            <Divider />
            <Row icon={Plus} color={theme.accentBlue} title={t('புதிய ஜாதகம்', 'Add a new chart')} sub={t('பெயர், தேதி, நேரம், ஊர்', 'Name, date, time and place')} onPress={() => router.push('/newchart' as Href)} />
          </Group>
        </Reveal>

        <Reveal delay={170} style={{ gap: 8 }}>
          <Group label={t('கணக்கீட்டு முறை (அயனாம்சம்)', 'CALCULATION METHOD (AYANAMSA)')}>
            {AYANAMSA_OPTIONS.map((o, i) => {
              const on = ayanamsa === o.id;
              return (
                <View key={o.id}>
                  {i > 0 ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginLeft: 54 }} /> : null}
                  <Pressable
                    onPress={() => setAyanamsa(o.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.opt, on && { backgroundColor: theme.accentBlueSoft }]}
                  >
                    <View style={[styles.radio, { borderColor: on ? theme.accentBlue : theme.border, backgroundColor: on ? theme.accentBlue : 'transparent' }]}>
                      {on ? <Check size={13} color="#FFF" strokeWidth={3.4} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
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
                </View>
              );
            })}
          </Group>
          <Text style={[styles.note, { color: theme.textMuted }]}>
            {t(
              'இது ஜாதகம், பொருத்தம் ஆகியவற்றுக்குப் பொருந்தும். நாட்காட்டி & பஞ்சாங்கம் எப்போதும் லஹிரி (திருக்கணிதம்) முறையில் கணிக்கப்படும். தமிழ்நாட்டில் இயல்பு: லஹிரி.',
              'Applies to Jathagam and Porutham. The calendar and almanac always use Lahiri (Thirukanitha). Default for Tamil Nadu: Lahiri.'
            )}
          </Text>
          <Card style={{ overflow: 'hidden' }}>
            <Row icon={Info} color={theme.textMuted} title={t('பொருத்தம்', 'Porutham')} sub={t('தமிழ் 10 பொருத்தம் · ரஜ்ஜு & வேதை கட்டாயம்', 'Tamil 10-porutham · Rajju & Vedhai mandatory')} right={<View />} />
            <Divider />
            <Row icon={Calculator} color={theme.gold} title={t('பாவ முறை', 'House system')} sub={t('முழு ராசி பாவம்', 'Whole-sign houses')} right={<View />} />
          </Card>
        </Reveal>

        <Reveal delay={190} style={{ gap: 8 }}>
          <Group label={t('AI ப்ராம்ப்ட்', 'AI PROMPTS')}>
            <Row
              icon={Flower2}
              color={theme.rose}
              title={t('உடல் பொருத்த பகுப்பாய்வு (18+)', 'Physical compatibility (18+)')}
              sub={t(
                'திருமணப் பொருத்த AI ப்ராம்ப்டில் வெளிப்படையான உடல் பொருத்த பகுதியைச் சேர்க்கும்: பொருத்தம், சிறந்த நேரம், விருப்பங்கள், செய்ய வேண்டியவை.',
                'Adds a frank physical-compatibility section to the marriage AI prompt: how it will be, best timing, what each likes, what to do.'
              )}
              right={<Switch value={physicalCompat} onValueChange={setPhysicalCompat} trackColor={{ true: theme.accentBlue, false: theme.bgSubtle }} />}
            />
          </Group>
          <Text style={[styles.note, { color: theme.textMuted }]}>{t('முதிர்ந்தவர்களுக்கு மட்டும். இயல்பாக அணைக்கப்பட்டிருக்கும்.', 'For adults only. Off by default.')}</Text>
        </Reveal>

        <Reveal delay={230}>
          <Group label={t('பற்றி', 'ABOUT')}>
            <Row icon={Info} color={theme.accentBlue} title={t('விண்ணொளி', 'Vinnoli')} sub={`${t('பதிப்பு', 'Version')} ${Constants.expoConfig?.version ?? '1.0.0'}`} right={<View />} />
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
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, padding: 16 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  pLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  pName: { color: '#FFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  pMeta: { color: 'rgba(255,255,255,0.82)', fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  group: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 13, minHeight: 60 },
  opt: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 12 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '800' },
  rowSub: { fontSize: 12, lineHeight: 17, marginTop: 1 },
  note: { fontSize: 11.5, lineHeight: 17, paddingHorizontal: 6, marginTop: 8 },
});
