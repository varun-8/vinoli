import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import { ArrowUp, ChevronLeft, Plus, Settings2 } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { askAi, ChatTurn, isAiEnabled, isAiReady, PROVIDER_DEFAULTS, useAiConfig } from '../src/services/aiConfig';
import { AiFocus, AiSections, buildChartText, DEFAULT_AI_SECTIONS, requiredSections } from '../src/vedic/exportText';
import { FullChartResult } from '../src/vedic/chart';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { Markdown } from '../src/components/ai/Markdown';
import { TOPICS } from '../src/components/ai/topics';
import { PressScale, Reveal } from '../src/components/ui';

interface Msg extends ChatTurn {
  /** Friendly text shown instead of the (long) prompt that is actually sent. */
  label?: string;
}

const FOLLOW_UPS: [string, string][] = [
  ['எப்போது நல்ல காலம்?', 'When is the best time?'],
  ['என்ன பரிகாரம் செய்யலாம்?', 'What remedies help?'],
  ['எளிமையாகச் சுருக்கிச் சொல்லுங்கள்', 'Summarise in simple words'],
];

const SYSTEM = [
  'You are an expert Tamil/Vedic astrologer. The first user message holds the complete chart data computed by the app (sidereal, whole-sign houses, Vimshottari dasha) together with the task; answer strictly from that data and sound Jyotish principles.',
  'Format for a phone screen: short markdown headings, concise bullets, bold for key conclusions. Say plainly when something is uncertain, and never present medical, legal or financial outcomes as certain.',
].join('\n');

/** The same data the copy-paste prompt carries: the topic's houses, lords, charts, dasha and every section it needs. */
function promptFor(chart: FullChartResult, focus: AiFocus, reply: 'ta' | 'en', here: { lat: number; lng: number; timezone: string; label: string }, question = '') {
  const sections: AiSections = { ...DEFAULT_AI_SECTIONS };
  requiredSections([focus]).forEach((k) => (sections[k] = true));
  return buildChartText(chart, { focus: [focus], reply, sections, question, here });
}

/** Sample reply for testing mode, built from the real chart so the layout can be judged without a key. */
function sampleReply(chart: FullChartResult, topicTitle: string, lang: 'ta' | 'en') {
  const d = chart.dasha;
  const en = [
    `## ${topicTitle}: sample reading`,
    `This is a **built-in sample** (testing mode). Nothing was sent to any AI service.`,
    `### What the chart shows`,
    `- **Lagna** ${chart.ascendant.en}, **Moon** in ${chart.moonSign.en}, star **${chart.nakshatra.en}** (pada ${chart.nakshatra.pada})`,
    `- Strongest planet: **${chart.strongest.en}**; needs care: **${chart.weakest.en}**`,
    `- Running **${d.currentMahadasha.lordEn}** dasha / **${d.currentBhukti.lordEn}** bhukti`,
    `### Outlook`,
    `1. Steady progress when you act in ${d.currentMahadasha.lordEn} periods that favour the topic.`,
    `2. Avoid rushed decisions while the weakest planet is activated.`,
    `3. Review again when the bhukti changes (${d.currentBhukti.endIso.slice(0, 10)}).`,
    `**Verdict:** Good / Mixed — sample only.`,
  ];
  const ta = [
    `## ${topicTitle}: மாதிரி பலன்`,
    `இது **உள்ளமைந்த மாதிரி** (சோதனை முறை). எந்த AI சேவைக்கும் எதுவும் அனுப்பப்படவில்லை.`,
    `### ஜாதகம் காட்டுவது`,
    `- **லக்னம்** ${chart.ascendant.ta}, **ராசி** ${chart.moonSign.ta}, **நட்சத்திரம்** ${chart.nakshatra.ta} (பாதம் ${chart.nakshatra.pada})`,
    `- பலமான கிரகம்: **${chart.strongest.ta}**; கவனம் தேவை: **${chart.weakest.ta}**`,
    `- நடப்பு **${d.currentMahadasha.lordTa}** தசை / **${d.currentBhukti.lordTa}** புக்தி`,
    `### பார்வை`,
    `1. ${d.currentMahadasha.lordTa} தசையில் தொடர்ந்த முயற்சி பலன் தரும்.`,
    `2. பலவீனமான கிரகம் இயங்கும் காலத்தில் அவசர முடிவுகள் வேண்டாம்.`,
    `3. புக்தி மாறும்போது (${d.currentBhukti.endIso.slice(0, 10)}) மீண்டும் பாருங்கள்.`,
    `**முடிவு:** நன்று / கலப்பு — மாதிரி மட்டும்.`,
  ];
  return (lang === 'ta' ? ta : en).join('\n');
}

/** In-app AI astrologer: pick a life area for a full reading, then keep asking, all inside the app. */
export default function AiChatScreen() {
  const { theme, t, lang, chart, location } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { config, loaded } = useAiConfig();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const abort = useRef<AbortController | null>(null);

  const [turns, setTurns] = useState<Msg[]>([]);
  const [topic, setTopic] = useState<(typeof TOPICS)[number] | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  }, [turns, busy]);

  const live = isAiReady(config);
  const enabled = isAiEnabled(config);
  const testing = !live && config.testMode;
  const replyLang: 'ta' | 'en' = lang === 'ta' ? 'ta' : 'en';
  const here = { lat: location.lat, lng: location.lng, timezone: location.timezone, label: location.label };
  const title = (tp: (typeof TOPICS)[number]) => (lang === 'ta' ? tp.ta : tp.en);

  const run = async (history: Msg[], sampleTitle: string) => {
    setTurns(history);
    setError('');
    setBusy(true);
    abort.current?.abort();
    abort.current = new AbortController();
    try {
      let answer: string;
      if (testing) {
        await new Promise((r) => setTimeout(r, 1100));
        answer = sampleReply(chart, sampleTitle, replyLang);
      } else {
        answer = await askAi(config, SYSTEM, history.map(({ role, content }) => ({ role, content })), abort.current.signal);
      }
      setTurns([...history, { role: 'assistant', content: answer }]);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const startTopic = (tp: (typeof TOPICS)[number]) => {
    if (busy) return;
    setTopic(tp);
    void run([{ role: 'user', content: promptFor(chart, tp.id, replyLang, here), label: `${tp.emoji} ${title(tp)}` }], title(tp));
  };

  const send = (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setDraft('');
    if (turns.length === 0) {
      const tp = TOPICS[0];
      setTopic(null);
      void run([{ role: 'user', content: promptFor(chart, tp.id, replyLang, here, q), label: q }], q);
    } else {
      void run([...turns, { role: 'user', content: q }], topic ? title(topic) : q);
    }
  };

  const reset = () => {
    abort.current?.abort();
    setTurns([]);
    setTopic(null);
    setError('');
    setBusy(false);
  };

  const subtitle = testing
    ? t('சோதனை முறை · மாதிரி பதில்கள்', 'Test mode · sample replies')
    : live
      ? `${PROVIDER_DEFAULTS[config.provider].label} · ${config.model.trim() || PROVIDER_DEFAULTS[config.provider].model}`
      : t('அமைக்கப்படவில்லை', 'Not set up');

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.bar, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')} style={styles.barBtn}>
          <ChevronLeft size={24} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('AI ஜோதிடம்', 'AI Jyotish')}</Text>
          <Text style={[styles.sub, { color: testing ? theme.amber : theme.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {turns.length > 0 ? (
          <Pressable onPress={reset} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('புதிய பலன்', 'New reading')} style={styles.barBtn}>
            <Plus size={22} color={theme.textPrimary} />
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.push('/settings' as Href)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('அமைப்புகள்', 'Settings')} style={styles.barBtn}>
          <Settings2 size={20} color={theme.textMuted} />
        </Pressable>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!loaded ? null : !enabled ? (
          <View style={[styles.empty, { borderColor: theme.border }]}>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{t('முதலில் AI-ஐ இணைக்கவும்', 'Connect an AI first')}</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('அமைப்புகளில் API key-ஐச் சேமிக்கவும் (அல்லது சோதனை முறையை இயக்கவும்).', 'Save an API key in Settings (or turn on Testing mode to preview this screen).')}
            </Text>
            <PressScale onPress={() => router.push('/settings' as Href)} scaleTo={0.97}>
              <View style={[styles.cta, { backgroundColor: theme.textPrimary }]}>
                <Text style={[styles.ctaText, { color: theme.bgCanvas }]}>{t('அமைப்புகளைத் திற', 'Open Settings')}</Text>
              </View>
            </PressScale>
          </View>
        ) : turns.length === 0 ? (
          <Reveal style={{ gap: 18 }}>
            <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
              <SkyCardBackground planet="Ju" />
              <Text style={styles.heroCap}>{t('உங்கள் ஜாதகம்', 'YOUR CHART')}</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {chart.input.name}
              </Text>
              <Text style={styles.heroMeta} numberOfLines={1}>
                {lang === 'ta' ? `${chart.ascendant.ta} லக்னம் · ${chart.moonSign.ta} ராசி · ${chart.nakshatra.ta}` : `${chart.ascendant.en} lagna · ${chart.moonSign.en} moon · ${chart.nakshatra.en}`}
              </Text>
            </LinearGradient>
            <View style={{ gap: 4 }}>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('எதைப் பற்றிய பலன்?', 'Choose a reading')}</Text>
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>{t('தேர்ந்தெடுத்தால் முழு ஜாதகத் தரவுடன் இங்கேயே பலன் வரும்.', 'Tap a topic and your full chart data is read here, inside the app.')}</Text>
            </View>
            <View style={styles.grid}>
              {TOPICS.map((tp) => (
                <View key={tp.id} style={styles.cell}>
                  <PressScale onPress={() => startTopic(tp)} scaleTo={0.96}>
                    <View style={[styles.tile, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                      <Text style={styles.tileEmoji}>{tp.emoji}</Text>
                      <Text style={[styles.tileTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                        {title(tp)}
                      </Text>
                      <Text style={[styles.tileSub, { color: theme.textMuted }]} numberOfLines={1}>
                        {lang === 'ta' ? tp.subTa : tp.subEn}
                      </Text>
                    </View>
                  </PressScale>
                </View>
              ))}
            </View>
          </Reveal>
        ) : (
          <>
            {topic ? (
              <View style={[styles.topicPill, { backgroundColor: theme.bgSubtle }]}>
                <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }}>
                  {topic.emoji} {title(topic)}
                </Text>
              </View>
            ) : null}
            {turns.map((m, i) =>
              m.role === 'user' ? (
                i === 0 && topic ? null : (
                  <View key={i} style={[styles.userBubble, { backgroundColor: theme.textPrimary }]}>
                    <Text style={{ color: theme.bgCanvas, fontSize: 15, lineHeight: 22 }}>{m.label ?? m.content}</Text>
                  </View>
                )
              ) : (
                <Reveal key={i} distance={10} style={[styles.answer, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                  <Markdown text={m.content} />
                </Reveal>
              )
            )}
            {busy ? (
              <View style={[styles.answer, { backgroundColor: theme.bgSurface, borderColor: theme.border, gap: 10 }]}>
                <View style={styles.thinkRow}>
                  <ActivityIndicator size="small" color={theme.textMuted} />
                  <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600' }}>{t('ஜாதகத்தை ஆராய்கிறது…', 'Reading your chart…')}</Text>
                </View>
                {[0.9, 0.7, 0.8].map((w, i) => (
                  <View key={i} style={{ height: 10, width: `${w * 100}%`, borderRadius: 5, backgroundColor: theme.bgSubtle }} />
                ))}
              </View>
            ) : null}
            {error ? <Text style={[styles.err, { color: theme.rose }]}>{error}</Text> : null}
            {!busy && turns.length > 0 && turns[turns.length - 1].role === 'assistant' ? (
              <View style={styles.followRow}>
                {FOLLOW_UPS.map(([ta, en]) => (
                  <Pressable key={en} onPress={() => send(lang === 'ta' ? ta : en)} accessibilityRole="button" style={[styles.follow, { borderColor: theme.border }]}>
                    <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '600' }}>{t(ta, en)}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {enabled ? (
        <View style={[styles.composer, { borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholder={turns.length ? t('மேலும் கேளுங்கள்…', 'Ask a follow-up…') : t('அல்லது உங்கள் கேள்வியை எழுதுங்கள்…', 'Or type your own question…')}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary, backgroundColor: theme.bgSubtle }]}
          />
          <Pressable
            onPress={() => send(draft)}
            disabled={busy || !draft.trim()}
            accessibilityRole="button"
            accessibilityLabel={t('அனுப்பு', 'Send')}
            style={[styles.send, { backgroundColor: theme.textPrimary, opacity: busy || !draft.trim() ? 0.3 : 1 }]}
          >
            <ArrowUp size={20} color={theme.bgCanvas} strokeWidth={2.6} />
          </Pressable>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  barBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  body: { padding: 16, gap: 14, flexGrow: 1 },
  hero: { borderRadius: 26, padding: 20, gap: 4, overflow: 'hidden' },
  heroCap: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  heroName: { color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  heroMeta: { color: 'rgba(255,255,255,0.88)', fontSize: 13, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48.4%' },
  tile: { borderWidth: 1, borderRadius: 20, padding: 14, gap: 2, minHeight: 106 },
  tileEmoji: { fontSize: 26, marginBottom: 6 },
  tileTitle: { fontSize: 15, fontWeight: '800' },
  tileSub: { fontSize: 12, fontWeight: '500' },
  empty: { borderWidth: 1, borderRadius: 20, padding: 20, gap: 10 },
  emptyTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  emptyText: { fontSize: 13.5, lineHeight: 20 },
  cta: { minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  ctaText: { fontSize: 15, fontWeight: '800' },
  topicPill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '88%', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12 },
  answer: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 22, padding: 18 },
  thinkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  err: { fontSize: 13, fontWeight: '600', lineHeight: 19 },
  followRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  follow: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 46, maxHeight: 130, borderRadius: 23, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
