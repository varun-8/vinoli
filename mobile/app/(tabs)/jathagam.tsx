import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  Clock,
  Compass,
  Grid,
  Hourglass,
  Landmark,
  MapPin,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Undo2,
} from 'lucide-react-native';
import { RELATION_LABELS, SavedProfile, useVinnoli } from '../../src/context/AppContext';
import { Card, PressScale, Reveal, ScreenTitle } from '../../src/components/ui';
import { AiExportCard } from '../../src/components/AiExportCard';
import { ConfirmSheet } from '../../src/components/ConfirmSheet';
import { ActionSheet } from '../../src/components/ActionSheet';
import { castBirthChart } from '../../src/vedic/chart';
import { BirthSkyWheel } from '../../src/components/jathagam/BirthSkyWheel';

const DECK_W = 128;

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export default function JathagamScreen() {
  const { theme, t, lang, activeInput, chart, savedProfiles, selectProfile, deleteProfile, addFamilyProfile, ayanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const [nowMs] = useState(() => Date.now());

  // ---- delete workflow: confirm sheet -> delete -> undo toast ----
  const [menuFor, setMenuFor] = useState<SavedProfile | null>(null);
  const [pending, setPending] = useState<SavedProfile | null>(null);
  const [removed, setRemoved] = useState<SavedProfile | null>(null);
  const toast = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const summary = (p: SavedProfile | null) => {
    if (!p) return [];
    const c = p.id === activeInput.id ? chart : castBirthChart({ ...p, ayanamsa });
    return [
      `${t('ராசி', 'Rasi')}: ${L(c.moonSign.ta, c.moonSign.en)}`,
      `${t('லக்னம்', 'Lagna')}: ${L(c.ascendant.ta, c.ascendant.en)}`,
      L(c.nakshatra.ta, c.nakshatra.en),
    ];
  };
  const menuChips = useMemo(() => summary(menuFor), [menuFor, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const pendingChips = useMemo(() => summary(pending), [pending, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const askDelete = (target: SavedProfile) => {
    if (savedProfiles.length <= 1) {
      Alert.alert(t('நீக்க முடியாது', 'Cannot delete'), t('குறைந்தது ஒரு ஜாதகம் தேவை', 'At least one chart is required'));
      return;
    }
    setPending(target);
  };
  const hideToast = () => {
    Animated.timing(toast, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setRemoved(null));
  };
  const doDelete = () => {
    if (!pending) return;
    const gone = pending;
    setPending(null);
    deleteProfile(gone.id);
    setRemoved(gone);
    toast.setValue(0);
    Animated.spring(toast, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(hideToast, 6000);
  };
  const undoDelete = () => {
    if (!removed) return;
    addFamilyProfile(removed, removed.relation);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    hideToast();
  };
  const editChart = (id: string) => router.push({ pathname: '/newchart', params: { id } } as Href);

  const cards = useMemo(() => {
    const m: Record<string, ReturnType<typeof castBirthChart>> = {};
    for (const p of savedProfiles) m[p.id] = p.id === activeInput.id ? chart : castBirthChart({ ...p, ayanamsa });
    return m;
  }, [savedProfiles, activeInput.id, chart, ayanamsa]);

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

  const dm = chart.dasha.currentMahadasha;
  const dashaProgress = Math.min(1, Math.max(0, (nowMs - Date.parse(dm.startIso)) / (Date.parse(dm.endIso) - Date.parse(dm.startIso))));
  const placeShort = activeInput.place.split(',')[0];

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
            <PressScale onPress={() => router.push('/newchart' as Href)} scaleTo={0.92} accessibilityRole="button" accessibilityLabel={t('புதிய ஜாதகம் சேர்', 'Add new chart')}>
              <LinearGradient colors={theme.gradientPrimary} style={styles.addFab}>
                <Plus size={20} color="#FFF" strokeWidth={2.8} />
              </LinearGradient>
            </PressScale>
          }
        />

        {/* Profile deck */}
        <Reveal delay={40}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.deck}
            style={{ marginHorizontal: -16 }}
            snapToInterval={DECK_W + 10}
            decelerationRate="fast"
          >
            {savedProfiles.map((p) => {
              const active = p.id === activeInput.id;
              const c = cards[p.id];
              const r = RELATION_LABELS[p.relation] || RELATION_LABELS.other;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => selectProfile(p)}
                  onLongPress={() => setMenuFor(p)}
                  delayLongPress={450}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityHint={t('திருத்த அல்லது நீக்க நீண்ட நேரம் அழுத்தவும்', 'Hold for edit and delete')}
                >
                  <LinearGradient
                    colors={active ? theme.gradientPrimary : [theme.bgSurface, theme.bgSurface]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.deckCard, { borderColor: active ? 'transparent' : theme.border }]}
                  >
                    <View style={styles.deckTop}>
                      <View style={[styles.deckAvatar, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : theme.accentBlueSoft }]}>
                        <Text style={[styles.deckInitial, { color: active ? '#FFF' : theme.accentBlue }]}>{p.name.trim().charAt(0).toUpperCase()}</Text>
                      </View>
                      <Text style={[styles.deckSym, { color: active ? 'rgba(255,255,255,0.85)' : theme.gold }]}>{c?.moonSign.symbol}</Text>
                    </View>
                    <Text style={[styles.deckName, { color: active ? '#FFF' : theme.textPrimary }]} numberOfLines={1}>
                      {p.name.split(' ')[0]}
                    </Text>
                    <Text style={[styles.deckMeta, { color: active ? 'rgba(255,255,255,0.8)' : theme.textMuted }]} numberOfLines={1}>
                      {L(r.ta.split(' ')[0], r.en)}
                      {c ? ` · ${L(c.moonSign.ta, c.moonSign.en)}` : ''}
                    </Text>
                  </LinearGradient>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/newchart' as Href)} accessibilityRole="button" accessibilityLabel={t('புதிய ஜாதகம் சேர்', 'Add new chart')}>
              <View style={[styles.deckCard, styles.deckAdd, { borderColor: theme.border }]}>
                <Plus size={22} color={theme.textMuted} />
                <Text style={[styles.deckMeta, { color: theme.textMuted }]}>{t('புதிது', 'Add')}</Text>
              </View>
            </Pressable>
          </ScrollView>
        </Reveal>

        {/* Active chart hero */}
        <Reveal key={activeInput.id} delay={60} distance={14}>
          <PressScale onPress={() => router.push('/jathagam-detail' as Href)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={t('முழு விவரங்கள்', 'Full details')}>
          <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View pointerEvents="none" style={styles.glowA} />
            <View pointerEvents="none" style={styles.glowB} />
            <View style={styles.heroTag}>
              <Text style={styles.heroTagText}>{L(rel.ta, rel.en)}</Text>
            </View>
            <View>
              <Text style={styles.heroName} numberOfLines={2}>
                {activeInput.name}
              </Text>
              <View style={styles.metaRow}>
                {[
                  { Icon: CalendarDays, text: activeInput.date },
                  { Icon: Clock, text: activeInput.time },
                  { Icon: MapPin, text: placeShort },
                ].map(({ Icon, text }) => (
                  <View key={text} style={styles.metaChip}>
                    <Icon size={12} color="rgba(255,255,255,0.9)" />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.wheelBox}>
              <BirthSkyWheel chart={chart} />
              <Text style={styles.wheelCap}>{t('பிறந்த நேர வானம்', 'SKY AT BIRTH')}</Text>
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

            <View style={styles.dashaStrip}>
              <View style={styles.dashaHead}>
                <Hourglass size={14} color="rgba(255,255,255,0.85)" />
                <Text style={styles.dashaCap}>{t('நடப்பு தசை', 'RUNNING DASHA')}</Text>
                <View style={{ flex: 1 }} />
                <Text style={styles.dashaPct}>{Math.round(dashaProgress * 100)}%</Text>
              </View>
              <Text style={styles.dashaName}>
                {L(dm.lordTa, dm.lordEn)} · {L(chart.dasha.currentBhukti.lordTa, chart.dasha.currentBhukti.lordEn)}
              </Text>
              <View style={styles.dashaTrack}>
                <View style={[styles.dashaFill, { width: `${Math.round(dashaProgress * 100)}%` }]} />
              </View>
            </View>

            <View style={styles.cta}>
              <Text style={styles.ctaText}>{t('கட்டம் & முழு விவரங்கள்', 'Chart & full details')}</Text>
              <ChevronRight size={16} color="#FFF" strokeWidth={2.6} />
            </View>
          </LinearGradient>
          </PressScale>
        </Reveal>

        {/* Tools bento */}
        <Reveal key={`a-${activeInput.id}`} delay={80} distance={12} style={{ gap: 10 }}>
          <Text style={[styles.sectionCap, { color: theme.textMuted }]}>{t('கருவிகள்', 'TOOLS')}</Text>
          <View style={styles.bento}>
            <View style={{ flex: 1.15 }}>
              <PressScale onPress={() => router.push(actions[0].route as Href)} scaleTo={0.96} style={{ flex: 1 }}>
                <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bentoBig}>
                  <View pointerEvents="none" style={styles.bentoGrid}>
                    {Array.from({ length: 9 }, (_, i) => (
                      <View key={i} style={styles.bentoCell} />
                    ))}
                  </View>
                  <View style={styles.bentoIconBig}>
                    <Grid size={22} color="#FFF" strokeWidth={2.2} />
                  </View>
                  <View>
                    <Text style={styles.bentoBigTitle}>{L(actions[0].ta, actions[0].en)}</Text>
                    <Text style={styles.bentoBigSub}>{L(actions[0].subTa, actions[0].subEn)}</Text>
                  </View>
                </LinearGradient>
              </PressScale>
            </View>
            <View style={{ flex: 1, gap: 10 }}>
              {actions.slice(1).map((a) => (
                <PressScale key={a.route} onPress={() => router.push(a.route as Href)} scaleTo={0.96} style={{ flex: 1 }}>
                  <Card style={styles.bentoSmall}>
                    <View style={[styles.toolIcon, { backgroundColor: a.color + '22' }]}>
                      <a.icon size={20} color={a.color} strokeWidth={2.1} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.toolTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                        {L(a.ta, a.en)}
                      </Text>
                      <Text style={[styles.toolSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {L(a.subTa, a.subEn)}
                      </Text>
                    </View>
                  </Card>
                </PressScale>
              ))}
            </View>
          </View>
        </Reveal>

        {/* AI prompt */}
        <Reveal key={`ai-${activeInput.id}`} delay={90} distance={12} style={{ gap: 10 }}>
          <Text style={[styles.sectionCap, { color: theme.textMuted }]}>{t('AI உதவி', 'ASK AI')}</Text>
          <AiExportCard />
        </Reveal>

      </ScrollView>

      <ActionSheet
        visible={menuFor !== null}
        initial={menuFor?.name.trim().charAt(0).toUpperCase() ?? ''}
        title={menuFor?.name ?? ''}
        subtitle={menuFor ? `${menuFor.date} · ${menuFor.time} · ${menuFor.place.split(',')[0]}` : undefined}
        chips={menuChips}
        cancelLabel={t('மூடு', 'Close')}
        onClose={() => setMenuFor(null)}
        actions={[
          {
            key: 'edit',
            icon: Pencil,
            label: t('திருத்து', 'Edit details'),
            desc: t('பெயர், பாலினம், பிறந்த விவரங்கள்', 'Name, gender and birth details'),
            onPress: () => menuFor && editChart(menuFor.id),
          },
          {
            key: 'delete',
            icon: Trash2,
            tone: 'danger',
            label: t('நீக்கு', 'Delete chart'),
            desc: t('இந்தச் சாதனத்திலிருந்து நீக்கு', 'Remove it from this device'),
            onPress: () => menuFor && askDelete(menuFor),
          },
        ]}
      />

      {/* Delete confirmation */}
      <ConfirmSheet
        visible={pending !== null}
        tone="danger"
        icon={Trash2}
        title={t('இந்த ஜாதகத்தை நீக்கவா?', 'Delete this chart?')}
        message={t('சேமித்த விவரங்கள் இந்தச் சாதனத்திலிருந்து நீக்கப்படும்.', 'Its saved details will be removed from this device.')}
        subject={
          pending
            ? {
                initial: pending.name.trim().charAt(0).toUpperCase(),
                line1: pending.name,
                line2: `${pending.date} · ${pending.time} · ${pending.place.split(',')[0]}`,
                chips: pendingChips,
              }
            : undefined
        }
        notes={[
          t('நீக்கிய பின் 6 விநாடிகள் "செயல்தவிர்" செய்யலாம்.', 'You can undo for 6 seconds after deleting.'),
          ...(pending?.id === activeInput.id ? [t('மற்றொரு ஜாதகம் செயலில் வரும்.', 'Another chart will become active.')] : []),
        ]}
        confirmLabel={t('நீக்கு', 'Delete')}
        cancelLabel={t('வேண்டாம்', 'Keep it')}
        onConfirm={doDelete}
        onCancel={() => setPending(null)}
      />

      {/* Undo toast */}
      {removed ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.toastWrap,
            {
              bottom: 64 + Math.max(insets.bottom, 12) + 16,
              opacity: toast,
              transform: [{ translateY: toast.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
            },
          ]}
        >
          <View style={[styles.toast, { backgroundColor: theme.textPrimary }]}>
            <Trash2 size={16} color={theme.bgSurface} />
            <Text style={[styles.toastText, { color: theme.bgSurface }]} numberOfLines={1}>
              {t(`"${removed.name}" நீக்கப்பட்டது`, `"${removed.name}" deleted`)}
            </Text>
            <Pressable onPress={undoDelete} style={styles.undoBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('செயல்தவிர்', 'Undo')}>
              <Undo2 size={14} color={theme.accentBlue} />
              <Text style={{ color: theme.accentBlue, fontSize: 13, fontWeight: '800' }}>{t('செயல்தவிர்', 'Undo')}</Text>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 16 },
  addFab: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 11 },
  ctaText: { color: '#FFF', fontSize: 13.5, fontWeight: '800' },
  hero: { borderRadius: 30, padding: 20, gap: 14, overflow: 'hidden' },
  glowA: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -90, top: -70, backgroundColor: 'rgba(255,255,255,0.10)' },
  glowB: { position: 'absolute', width: 200, height: 200, borderRadius: 100, left: -80, bottom: 120, backgroundColor: 'rgba(255,233,168,0.08)' },
  wheelBox: { alignItems: 'center', gap: 4, paddingVertical: 4 },
  wheelCap: { color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
  heroTagText: { color: '#FFF', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.4 },
  heroName: { color: '#FFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%' },
  metaText: { color: '#FFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  dashaStrip: { backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 18, padding: 13, gap: 6 },
  dashaHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dashaCap: { color: 'rgba(255,255,255,0.75)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  dashaPct: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  dashaName: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  dashaTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  dashaFill: { height: 6, borderRadius: 3, backgroundColor: '#FFF' },
  sectionCap: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, paddingHorizontal: 4 },
  factRow: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 11, gap: 4 },
  factLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 10.5, fontWeight: '700' },
  factValue: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  deck: { paddingHorizontal: 16, gap: 10 },
  deckCard: { width: DECK_W, borderRadius: 24, padding: 12, gap: 4, borderWidth: 1, minHeight: 112 },
  deckAdd: { borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', width: 84 },
  deckTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  deckAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  deckInitial: { fontSize: 17, fontWeight: '800' },
  deckSym: { fontSize: 20, fontWeight: '700' },
  deckName: { fontSize: 15.5, fontWeight: '800' },
  deckMeta: { fontSize: 11.5, fontWeight: '600' },
  bento: { flexDirection: 'row', gap: 10, height: 172 },
  bentoBig: { flex: 1, borderRadius: 26, padding: 16, justifyContent: 'space-between', overflow: 'hidden' },
  bentoGrid: { position: 'absolute', right: -14, top: -14, width: 96, flexDirection: 'row', flexWrap: 'wrap', gap: 4, opacity: 0.35 },
  bentoCell: { width: 28, height: 28, borderRadius: 6, borderWidth: 1.2, borderColor: '#FFF' },
  bentoIconBig: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  bentoBigTitle: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  bentoBigSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  bentoSmall: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  toolIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  toolTitle: { fontSize: 14, fontWeight: '800', textAlign: 'center' },
  toolSub: { fontSize: 11, fontWeight: '500', textAlign: 'center', lineHeight: 15 },
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, paddingVertical: 10, paddingLeft: 16, paddingRight: 10, maxWidth: '100%' },
  toastText: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
});
