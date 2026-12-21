import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import { stagePromptDraft } from '../src/components/ai/promptDraft';
import { Baby, BriefcaseBusiness, CalendarDays, Check, ChevronLeft, ChevronRight, Compass, Copy, GraduationCap, Heart, House, ListChecks, Plane, Scale, Share2, SlidersHorizontal, Sparkles, UsersRound, Wallet, Workflow, FileText } from 'lucide-react-native';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { isAiEnabled, useAiConfig } from '../src/services/aiConfig';
import { useVinnoli } from '../src/context/AppContext';
import { castBirthChart, FullChartResult } from '../src/vedic/chart';
import { AiFocus, AiReplyLang, AiSections, buildCombinedReadingPrompt, DEFAULT_AI_SECTIONS, estimateTokens, isReadingSectionAvailable, readingEvidenceYears, requiredSections } from '../src/vedic/exportText';
import { Card, Reveal } from '../src/components/ui';
import { TOPICS } from '../src/components/ai/topics';


const topicIcons: Record<AiFocus, typeof Sparkles> = {
  general: Compass, career: BriefcaseBusiness, business: Workflow, finance: Wallet,
  marriage: Heart, children: Baby, family: UsersRound, health: Heart,
  education: GraduationCap, property: House, foreign: Plane, legal: Scale,
  spiritual: Sparkles, timing: CalendarDays,
};
const stepIcons = [ListChecks, SlidersHorizontal, FileText] as const;

const SECTION_ROWS: { key: keyof AiSections; emoji: string; ta: string; en: string; subTa: string; subEn: string; hot?: boolean }[] = [
  { key: 'birthPanchangam', emoji: '🗓️', ta: 'பிறந்த நாள் பஞ்சாங்கம்', en: 'Birth panchangam', subTa: 'திதி, யோகம், கரணம், தமிழ் தேதி', subEn: 'Tithi, yoga, karana, Tamil date', hot: true },
  { key: 'houseLords', emoji: '🏛️', ta: 'அனைத்து 12 பாவங்கள்', en: 'All 12 houses', subTa: 'அணைத்தால் தலைப்புக்குத் தேவையானவை மட்டும்', subEn: 'Off: only the houses this topic needs', hot: true },
  { key: 'karakas', emoji: '🧿', ta: 'ஜைமினி காரகர்கள்', en: 'Jaimini karakas', subTa: 'ஆத்மகாரகன், தாரகாரகன்…', subEn: 'Atmakaraka, Darakaraka…', hot: true },
  { key: 'doshas', emoji: '🔴', ta: 'தோஷ பரிசோதனை', en: 'Dosha checks', subTa: 'செவ்வாய் தோஷம், சனி கட்டம்', subEn: 'Sevvai dosham, Sade Sati', hot: true },
  { key: 'transits', emoji: '🪐', ta: 'கோசாரம் (இன்று)', en: 'Gochara (today)', subTa: 'இன்றைய கிரக நிலை, சந்திரனிலிருந்து', subEn: "Today's transits from Moon & Lagna", hot: true },
  { key: 'today', emoji: '🌅', ta: 'இன்றைய பஞ்சாங்கம்', en: "Today's panchangam", subTa: 'ராகு காலம், அபிஜித்…', subEn: 'Rahu Kalam, Abhijit…', hot: true },
  { key: 'remedies', emoji: '🛕', ta: 'பரிகார கோவில்கள்', en: 'Remedy temples', subTa: 'நவகிரக பரிகாரம்', subEn: 'Navagraha parihara suggestions', hot: true },
  { key: 'dashaTimeline', emoji: '⏳', ta: 'தசா காலவரிசை', en: 'Dasha timeline', subTa: 'மகா தசை + புக்திகள்', subEn: 'Mahadashas + current Bhuktis' },
  { key: 'vargas', emoji: '🔢', ta: 'அனைத்து வர்க்கங்கள்', en: 'All divisional charts', subTa: 'தலைப்புக்கு நம்பகமான வர்க்கங்கள் தானாகச் சேரும். இதை இயக்கினால் கிடைக்கும் கூடுதல் வர்க்கங்களும் கோரப்படும்.', subEn: 'Relevant reliable charts are automatic. Turn this on to request additional available charts.' },
  { key: 'ashtakavarga', emoji: '📊', ta: 'அஷ்டகவர்க்கம்', en: 'Ashtakavarga', subTa: 'சர்வாஷ்டகவர்க்க பிந்துக்கள்', subEn: 'Sarvashtakavarga bindus' },
];

const CORE_ITEMS = [
  { ta: 'ஜாதகம் & லக்னம்', en: 'Chart & Lagna' },
  { ta: 'கிரக நிலைகள்', en: 'Planets' },
  { ta: 'பாவங்கள்', en: 'Houses' },
  { ta: 'யோகங்கள்', en: 'Yogas' },
  { ta: 'விம்சோத்தரி தசை', en: 'Dasha' },
];

const STEPS = [
  { ta: 'கேள்வி', en: 'Ask', emoji: '💬' },
  { ta: 'சேர்', en: 'Include', emoji: '🧩' },
  { ta: 'நகலெடு', en: 'Copy', emoji: '📋' },
] as const;

function PromptChip({ active, onPress, children, accent, theme }: {
  active: boolean; onPress: () => void; children: string; accent: string; theme: ReturnType<typeof useVinnoli>['theme'];
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, { backgroundColor: active ? accent : theme.bgSubtle, borderColor: active ? accent : theme.border }]}
    >
      <Text style={{ color: active ? '#FFF' : theme.textPrimary, fontSize: 13, fontWeight: '700' }}>{children}</Text>
    </Pressable>
  );
}

function AiPromptScreen() {
  const { theme, t, lang, chart, location, savedProfiles, activeInput, ayanamsa } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { config: aiConfig } = useAiConfig();
  const aiReady = isAiEnabled(aiConfig);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // This section's own accent (violet) so it reads as a distinct area of the app.
  const [accent, accentDeep] = theme.tiles.violet;
  const heroColors: [string, string] = [accent, accentDeep];

  const [tab, setTab] = useState(0);
  const [previewTopic, setPreviewTopic] = useState<AiFocus | 'all'>('all');
  const [focus, setFocus] = useState<AiFocus[]>(['general']);
  const toggleTopic = (id: AiFocus) =>
    setFocus((cur) => (cur.includes(id) ? (cur.length > 1 ? cur.filter((x) => x !== id) : cur) : [...cur, id]));
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<AiReplyLang>('ta');
  const [picked, setSections] = useState<AiSections>(DEFAULT_AI_SECTIONS);
  // Sections the chosen topics need are switched on (and locked) automatically.
  const required = useMemo(() => requiredSections(focus), [focus]);
  const sections = useMemo<AiSections>(() => {
    const out = { ...picked };
    required.forEach((k) => (out[k] = true));
    return out;
  }, [picked, required]);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const goTab = (n: number) => {
    if (n === 2 && tab !== 2) { setPreviewTopic('all'); setCopied(false); }
    setTab(n);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const partners = savedProfiles.filter((p) => p.id !== activeInput.id);
  const partnerChart = useMemo<FullChartResult | undefined>(() => {
    const p = partners.find((x) => x.id === partnerId);
    return p ? castBirthChart({ ...p, ayanamsa }) : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerId, savedProfiles, ayanamsa]);

  const unknownTime = Boolean(chart.input.unknownTime);
  const activeTopic = previewTopic === 'all' && focus.length > 1 ? 'all'
    : previewTopic !== 'all' && focus.includes(previewTopic) ? previewTopic : focus[0] ?? 'general';
  const text = useMemo(
    () => tab !== 2 ? '' : buildCombinedReadingPrompt(chart, {
      focus: activeTopic === 'all' ? focus : activeTopic,
      reply,
      sections: picked,
      question,
      partner: (activeTopic === 'marriage' || activeTopic === 'all' && focus.includes('marriage')) ? partnerChart : undefined,
      here: { lat: location.lat, lng: location.lng, timezone: location.timezone, label: location.label },
    }),
    [tab, chart, activeTopic, focus, reply, picked, question, partnerChart, location]
  );
  const lines = text.split('\n').length;
  const approxTokens = estimateTokens(text);
  const onCount = SECTION_ROWS.filter(({ key }) => isReadingSectionAvailable(key, focus, unknownTime) && sections[key]).length;

  const toggle = (k: keyof AiSections, v: boolean) => setSections((s) => ({ ...s, [k]: v }));
  const setAll = (v: boolean) =>
    setSections(Object.fromEntries(Object.keys(DEFAULT_AI_SECTIONS).map((k) => [k, v])) as unknown as AiSections);

  const copy = async () => {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };
  const share = () => {
    Share.share({ message: text, title: `${chart.input.name} — Jathagam` }).catch(() => {});
  };

  const openPreparedChat = () => {
    if (!aiReady) { router.push('/settings' as Href); return; }
    const chosen = activeTopic === 'all' ? focus : [activeTopic];
    const language = reply === 'both' ? lang : reply;
    const topics = chosen.map((id) => {
      const tp = TOPICS.find((item) => item.id === id);
      const years = readingEvidenceYears(chart, id);
      return { id, label: (language === 'ta' ? tp?.ta : tp?.en) ?? id, years, allowTiming: years.length > 0 };
    });
    stagePromptDraft({ prompt: text, topics, language, profileId: activeInput.id });
    router.push({ pathname: '/ai-chat', params: { fromPrompt: '1' } } as Href);
  };



  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas }]}>
      <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[pageStyles.column, styles.hero, { paddingTop: insets.top + 10 }]}>
        <SkyCardBackground planet="Ju" />
        <View style={styles.heroTop}>
          <Pressable onPress={() => router.back()} style={styles.circle} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
            <ChevronLeft size={22} color="#FFF" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>{t('AI ஜோதிட ப்ராம்ப்ட்', 'AI Astrology Prompt')}</Text>
            <Text style={styles.heroSub} numberOfLines={1}>
              {chart.input.name}{unknownTime ? '' : ` · ${chart.ascendant.en} · ${chart.moonSign.en}`}
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Sparkles size={20} color="#FFF" strokeWidth={1.65} />
          </View>
        </View>

        {/* Step navigation */}
        <View style={styles.steps}>
          {STEPS.map((s, i) => {
            const active = tab === i;
            const StepIcon = stepIcons[i] ?? FileText;
            return (
              <Pressable
                key={s.en}
                onPress={() => goTab(i)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.stepBtn, { backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.16)' }]}
              >
                <StepIcon size={15} strokeWidth={1.7} color={active ? accent : "#FFF"} />
                <Text style={{ color: active ? accentDeep : '#FFF', fontSize: 12.5, fontWeight: '800' }}>
                  {i + 1}. {lang === 'ta' ? s.ta : s.en}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </LinearGradient>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[pageStyles.column, styles.body, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 0 ? (
          <Reveal key="t0" distance={10}>
            <View style={{ gap: 14 }}>
              <Card style={styles.card}>
                <View style={styles.rowHead}>
                  <Text style={[styles.step, { color: theme.textPrimary, flex: 1 }]}>{t('எதைப் பற்றி கேட்க?', 'What do you want to ask?')}</Text>
                  <View style={[styles.countPill, { backgroundColor: theme.bgSubtle }]}>
                    <Text style={{ color: accent, fontSize: 12, fontWeight: '800' }}>
                      {focus.length} {t('தேர்வு', 'selected')}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.hint, { color: theme.textMuted }]}>
                  {t('ஒன்று அல்லது பல தலைப்புகளைத் தொடவும்.', 'Tap one or more life areas.')}
                </Text>
                <View style={styles.topicGrid}>
                  {TOPICS.map((tp) => {
                    const on = focus.includes(tp.id);
                    const [c1, c2] = theme.tiles[tp.tone];
                    const TopicIcon = topicIcons[tp.id];
                    return (
                      <Pressable
                        key={tp.id}
                        onPress={() => toggleTopic(tp.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        style={styles.topicCell}
                      >
                        {on ? (
                          <LinearGradient colors={[c1, c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.topic}>
                            <View style={[styles.topicIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                              <TopicIcon size={17} strokeWidth={1.7} color="#FFF" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.topicName, { color: '#FFF' }]} numberOfLines={1}>{lang === 'ta' ? tp.ta : tp.en}</Text>
                              <Text style={[styles.topicSub, { color: 'rgba(255,255,255,0.85)' }]} numberOfLines={1}>{lang === 'ta' ? tp.subTa : tp.subEn}</Text>
                            </View>
                            <Check size={16} color="#FFF" strokeWidth={3} />
                          </LinearGradient>
                        ) : (
                          <View style={[styles.topic, { backgroundColor: theme.bgSubtle, borderColor: theme.border, borderWidth: 1 }]}>
                            <View style={[styles.topicIcon, { backgroundColor: c1 + '26' }]}>
                              <TopicIcon size={17} strokeWidth={1.7} color={c1} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.topicName, { color: theme.textPrimary }]} numberOfLines={1}>{lang === 'ta' ? tp.ta : tp.en}</Text>
                              <Text style={[styles.topicSub, { color: theme.textMuted }]} numberOfLines={1}>{lang === 'ta' ? tp.subTa : tp.subEn}</Text>
                            </View>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  value={question}
                  onChangeText={setQuestion}
                  placeholder={t('உங்கள் குறிப்பிட்ட கேள்வி (விருப்பம்)…', 'Your own question (optional)…')}
                  placeholderTextColor={theme.textMuted}
                  multiline
                  style={[styles.input, { backgroundColor: theme.bgSubtle, borderColor: theme.border, color: theme.textPrimary }]}
                />
              </Card>

              {focus.includes('marriage') && partners.length > 0 ? (
                <Card style={styles.card}>
                  <View style={styles.rowHead}>
                    <Text style={{ fontSize: 16 }}>💞</Text>
                    <Text style={[styles.step, { color: theme.textPrimary }]}>{t('துணையின் ஜாதகம் சேர்', 'Add partner chart')}</Text>
                  </View>
                  <Text style={[styles.hint, { color: theme.textMuted }]}>
                    {t('சேமித்த ஜாதகத்தை தேர்ந்தெடுத்தால் பொருத்த ஆய்வு சேரும்.', 'Pick a saved chart to include a compatibility section.')}
                  </Text>
                  <View style={styles.chipWrap}>
                    {partners.map((p) => (
                      <PromptChip accent={accent} theme={theme} key={p.id} active={p.id === partnerId} onPress={() => setPartnerId(p.id === partnerId ? null : p.id)}>
                        {p.name}
                      </PromptChip>
                    ))}
                  </View>
                </Card>
              ) : null}

              <Card style={styles.card}>
                <Text style={[styles.step, { color: theme.textPrimary }]}>{t('பதில் மொழி', 'Answer language')}</Text>
                <View style={styles.chipWrap}>
                  {([['ta', 'தமிழ்'], ['both', 'தமிழ் + English'], ['en', 'English']] as const).map(([id, label]) => (
                    <PromptChip accent={accent} theme={theme} key={id} active={reply === id} onPress={() => setReply(id)}>
                      {label}
                    </PromptChip>
                  ))}
                </View>
                <View style={[styles.note, { backgroundColor: theme.bgSubtle }]}>
                  <Text style={[styles.hint, { color: theme.textMuted }]}>
                    {t(
                      'தமிழ் ஜோதிட முறைப்படி, எதிர்மறையையும் மறைக்காமல் நேர்மையாக சொல்லும்படி AI-க்கு கட்டளை தானாக சேரும்.',
                      'The prompt automatically tells the AI to follow Tamil Jyotish and to be frank, without hiding negatives.'
                    )}
                  </Text>
                </View>
              </Card>
            </View>
          </Reveal>
        ) : null}

        {tab === 1 ? (
          <Reveal key="t1" distance={10}>
            <View style={{ gap: 14 }}>
              <Card style={styles.card}>
                <Text style={[styles.overline, { color: theme.textMuted }]}>{t('எப்போதும் சேரும்', 'ALWAYS INCLUDED')}</Text>
                <View style={styles.chipWrap}>
                  {unknownTime ? <Text style={[styles.hint, { color: theme.textMuted }]}>{t('பிறந்த நேரம் தெரியாததால், பிறப்பு விவரங்களும் நாள் முழுவதும் மாறாத சந்திரத் தகவல்களும் மட்டுமே சேரும்.', 'Birth time is unknown. Only birth details and Moon facts stable across the entire birth date can be included.')}</Text> : CORE_ITEMS.map((c) => (
                    <View key={c.en} style={[styles.coreChip, { backgroundColor: theme.greenSoft }]}>
                      <Check size={12} color={theme.green} strokeWidth={3} />
                      <Text style={{ color: theme.green, fontSize: 12, fontWeight: '700' }}>{lang === 'ta' ? c.ta : c.en}</Text>
                    </View>
                  ))}
                </View>
              </Card>

              <Card style={styles.card}>
                <View style={styles.rowHead}>
                  <Text style={[styles.step, { color: theme.textPrimary, flex: 1 }]}>
                    {t('ஆதாரப் பகுதிகள்', 'Evidence sections')}{unknownTime ? '' : ` · ${onCount}/${SECTION_ROWS.length}`}
                  </Text>
                  <Pressable disabled={unknownTime} onPress={() => setAll(onCount < SECTION_ROWS.length)} hitSlop={8} accessibilityRole="button">
                    <Text style={{ color: accent, fontSize: 12.5, fontWeight: '800' }}>
                      {unknownTime ? t('கிடைக்காது', 'Unavailable') : onCount < SECTION_ROWS.length ? t('அனைத்தும்', 'Select all') : t('நீக்கு', 'Clear')}
                    </Text>
                  </Pressable>
                </View>
                <Text style={[styles.hint, { color: theme.textMuted }]}>
                  {unknownTime ? t('பிறந்த நேரம் இல்லாததால் இந்தப் பகுதிகளைச் சேர்க்க முடியாது.', 'These sections are unavailable without a birth time.') : t(
                    'தேர்ந்த தலைப்புகளுக்குத் தேவையான பகுதிகள் தானாக இயக்கப்படும் (பூட்டப்பட்டவை). மற்றவை விருப்பம் மட்டும்.',
                    'Sections your chosen topics need are switched on automatically (locked). The rest are optional.'
                  )}
                </Text>
                {SECTION_ROWS.map((r, i) => (
                  <View key={r.key} style={[styles.sectionRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowHead}>
                        <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{r.emoji} {lang === 'ta' ? r.ta : r.en}</Text>
                        {!unknownTime && required.has(r.key) ? (
                          <View style={[styles.newTag, { backgroundColor: theme.greenSoft }]}>
                            <Text style={{ color: theme.green, fontSize: 9.5, fontWeight: '800' }}>{t('தானாக', 'AUTO')}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.rowSub, { color: theme.textMuted }]}>{!unknownTime && !isReadingSectionAvailable(r.key, focus) ? t('நலவாழ்வு வாசிப்பிற்கு பொருந்தாது', 'Not used for a wellbeing reading') : lang === 'ta' ? r.subTa : r.subEn}</Text>
                    </View>
                    <Switch
                      value={isReadingSectionAvailable(r.key, focus, unknownTime) && sections[r.key]}
                      disabled={!isReadingSectionAvailable(r.key, focus, unknownTime) || required.has(r.key)}
                      onValueChange={(v) => toggle(r.key, v)}
                      trackColor={{ true: accent, false: theme.border }}
                      accessibilityLabel={lang === 'ta' ? r.ta : r.en}
                    />
                  </View>
                ))}
              </Card>
            </View>
          </Reveal>
        ) : null}

        {tab === 2 ? (
          <Reveal key="t2" distance={10}>
            <View style={{ gap: 14 }}>
              <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.readyCard}>
                <SkyCardBackground planet="Ju" />
                <Text style={styles.readyTitle}>✅ {t('உங்கள் ப்ராம்ப்ட் தயார்', 'Your prompt is ready')}</Text>
                <Text style={styles.readySub} numberOfLines={2}>
                                    {activeTopic === 'all' ? t('தேர்ந்த அனைத்துத் தலைப்புகள்', 'All selected topics') : TOPICS.filter((item) => item.id === activeTopic).map((item) => lang === 'ta' ? item.ta : item.en).join('')}
                </Text>
                <View style={styles.statRow}>
                  {[
                    { v: String(lines), l: `📄 ${t('வரிகள்', 'Lines')}` },
                    { v: `~${approxTokens}`, l: `🔤 ${t('டோக்கன்', 'Tokens')}` },
                  ].map((s) => (
                    <View key={s.l} style={styles.readyStat}>
                      <Text style={styles.readyVal}>{s.v}</Text>
                      <Text style={styles.readyLbl}>{s.l}</Text>
                    </View>
                  ))}
                </View>
              </LinearGradient>
              {focus.length > 1 ? (
                <Card style={styles.card}>
                  <Text style={[styles.overline, { color: theme.textMuted }]}>{t('முன்னோட்டத் தேர்வு', 'CHOOSE A PREVIEW')}</Text>
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                    {t('அனைத்தையும் ஒன்றாக அல்லது ஒரு தலைப்பை மட்டும் நகலெடுக்கலாம்.', 'Copy all topics together or copy a single topic.')}
                  </Text>
                  <View style={styles.topicGrid}>
                    <PromptChip accent={accent} theme={theme} active={activeTopic === 'all'} onPress={() => { setPreviewTopic('all'); setCopied(false); }}>{t('தேர்ந்தவை அனைத்தும்', 'All selected')}</PromptChip>
                    {focus.map((id) => {
                      const opt = TOPICS.find((item) => item.id === id);
                      return opt ? (
                        <PromptChip accent={accent} theme={theme} key={id} active={id === activeTopic} onPress={() => { setPreviewTopic(id); setCopied(false); }}>
                          {lang === 'ta' ? opt.ta : opt.en}
                        </PromptChip>
                      ) : null;
                    })}
                  </View>
                </Card>
              ) : null}

              <Pressable onPress={openPreparedChat} accessibilityRole="button" style={[styles.askNow, { borderColor: theme.border, backgroundColor: theme.bgSurface, opacity: aiReady ? 1 : 0.55 }]}>
                <Text style={{ fontSize: 20 }}>{aiReady ? '💬' : '🔒'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.textPrimary, fontSize: 15, fontWeight: '800' }}>{t('இதே தலைப்புகளுடன் AI உரையாடலைத் திற', 'Open these topics in AI chat')}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 1 }}>{aiReady ? t('உங்கள் API key / சர்வர் மூலம்', 'Using your own API key or endpoint') : t('அமைப்புகளில் API key-ஐச் சேமித்தால் செயல்படும்', 'Save an API key in Settings to enable')}</Text>
                </View>
                <ChevronRight size={18} color={theme.textMuted} />
              </Pressable>

              <Card style={styles.card}>
                <Text style={[styles.overline, { color: theme.textMuted }]}>👀 {t('முன்னோட்டம்', 'PREVIEW')}</Text>
                <View style={[styles.preview, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
                  <ScrollView nestedScrollEnabled style={{ maxHeight: 420 }}>
                    <Text selectable style={[styles.mono, { color: theme.textPrimary }]}>{text}</Text>
                  </ScrollView>
                </View>
              </Card>

              <Card style={styles.card}>
                <Text style={[styles.overline, { color: theme.textMuted }]}>🚀 {t('அடுத்து என்ன?', 'WHAT NEXT')}</Text>
                {[
                  ['1', t('கீழே "ப்ராம்ப்ட் நகலெடு" தட்டவும்.', 'Tap "Copy prompt" below.')],
                  ['2', t('ChatGPT / Claude / Gemini திறக்கவும்.', 'Open ChatGPT, Claude or Gemini.')],
                  ['3', t('ஒட்டி அனுப்பினால் பலன் கிடைக்கும்.', 'Paste it and send to get your reading.')],
                ].map(([n, label]) => (
                  <View key={n} style={styles.nextRow}>
                    <View style={[styles.nextNum, { backgroundColor: accent }]}>
                      <Text style={styles.nextNumText}>{n}</Text>
                    </View>
                    <Text style={[styles.nextText, { color: theme.textPrimary }]}>{label}</Text>
                  </View>
                ))}
              </Card>
            </View>
          </Reveal>
        ) : null}
      </ScrollView>

      {/* Sticky action bar */}
      <View style={[pageStyles.column, styles.bar, { backgroundColor: theme.bgSurface, borderTopColor: theme.border, paddingBottom: insets.bottom + 12 }]}>
        {tab > 0 ? (
          <Pressable onPress={() => goTab(tab - 1)} style={[styles.sideBtn, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')}>
            <ChevronLeft size={20} color={accent} />
          </Pressable>
        ) : null}
        {tab < 2 ? (
          <Pressable onPress={() => goTab(tab + 1)} style={{ flex: 1 }} accessibilityRole="button">
            <LinearGradient colors={heroColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.mainBtn}>
              <Text style={styles.mainText}>{t('அடுத்து', 'Next')}: {lang === 'ta' ? STEPS[tab + 1].ta : STEPS[tab + 1].en}</Text>
              <ChevronRight size={18} color="#FFF" />
            </LinearGradient>
          </Pressable>
        ) : (
          <>
            <Pressable onPress={copy} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel={t('நகலெடு', 'Copy')}>
              <LinearGradient colors={copied ? theme.gradientSuccess : heroColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.mainBtn}>
                {copied ? <Check size={18} color="#FFF" strokeWidth={3} /> : <Copy size={18} color="#FFF" />}
                <Text style={styles.mainText}>{copied ? t('நகலெடுக்கப்பட்டது!', 'Copied!') : t('ப்ராம்ப்ட் நகலெடு', 'Copy prompt')}</Text>
              </LinearGradient>
            </Pressable>
            <Pressable onPress={share} style={[styles.sideBtn, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]} accessibilityRole="button" accessibilityLabel={t('பகிர்', 'Share')}>
              <Share2 size={19} color={accent} />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { overflow: 'hidden', paddingHorizontal: 16, paddingBottom: 14, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circle: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { color: '#FFF', fontSize: 19, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, marginTop: 1 },
  steps: { flexDirection: 'row', gap: 8 },
  stepBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, borderRadius: 14, paddingHorizontal: 6 },
  body: { padding: 16, gap: 14 },
  card: { padding: 16, gap: 12 },
  askNow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 14 },
  step: { fontSize: 15, fontWeight: '800' },
  overline: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  hint: { fontSize: 12, lineHeight: 17 },
  note: { borderRadius: 12, padding: 10 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countPill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  topicGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicCell: { width: '48.6%' },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 10, minHeight: 60 },
  topicIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  topicName: { fontSize: 13, fontWeight: '800' },
  topicSub: { fontSize: 10.5, fontWeight: '500', marginTop: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 15, minHeight: 40, justifyContent: 'center' },
  coreChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13.5, minHeight: 72, textAlignVertical: 'top' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11.5, marginTop: 1 },
  newTag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  statRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  readyCard: { borderRadius: 28, padding: 18, gap: 8, overflow: 'hidden' },
  readyTitle: { color: '#FFF', fontSize: 19, fontWeight: '800' },
  readySub: { color: 'rgba(255,255,255,0.88)', fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  readyStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 10, alignItems: 'center', gap: 2 },
  readyVal: { color: '#FFF', fontSize: 20, fontWeight: '800' },
  readyLbl: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '700' },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nextNum: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  nextNumText: { color: '#FFF', fontSize: 12.5, fontWeight: '800' },
  nextText: { flex: 1, fontSize: 13.5, fontWeight: '600', lineHeight: 19 },
  preview: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: 12 },
  mono: { fontSize: 11, lineHeight: 16, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  bar: { position: 'absolute', bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  mainBtn: { minHeight: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  mainText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  sideBtn: { width: 52, height: 52, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

export default function AiPromptRoute() {
  return <AiPromptScreen />;
}
