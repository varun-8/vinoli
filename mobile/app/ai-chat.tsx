import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import { ArrowUp, Bot, ChevronLeft, Plus, RotateCcw, Settings2, Square } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { isAiEnabled, isAiReady, PROVIDER_DEFAULTS, useAiConfig } from '../src/services/aiConfig';
import { useAiThread } from '../src/components/ai/useAiThread';
import { AnswerCard } from '../src/components/ai/AnswerCard';
import { Thinking } from '../src/components/ai/Thinking';
import { AiFocus, AiSections, buildChartText, DEFAULT_AI_SECTIONS, requiredSections } from '../src/vedic/exportText';
import { FullChartResult } from '../src/vedic/chart';
import { SkyCardBackground, skyColors } from '../src/components/jathagam/SkyCardBackground';
import { TOPICS } from '../src/components/ai/topics';
import { PressScale, Reveal } from '../src/components/ui';

const FOLLOW_UPS: [string, string][] = [
  ['எப்போது நல்ல காலம்?', 'When is the best time?'],
  ['என்ன பரிகாரம் செய்யலாம்?', 'What remedies help?'],
  ['எளிமையாகச் சுருக்கிச் சொல்லுங்கள்', 'Summarise in simple words'],
];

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

  const live = isAiReady(config);
  const enabled = isAiEnabled(config);
  const testing = !live && config.testMode;
  const replyLang: 'ta' | 'en' = lang === 'ta' ? 'ta' : 'en';
  const here = { lat: location.lat, lng: location.lng, timezone: location.timezone, label: location.label };
  const title = (tp: (typeof TOPICS)[number]) => (lang === 'ta' ? tp.ta : tp.en);

  const [topic, setTopic] = useState<(typeof TOPICS)[number] | null>(null);
  const [draft, setDraft] = useState('');
  const thread = useAiThread(config, (ttl) => sampleReply(chart, ttl, replyLang));
  const { turns, busy, error } = thread;

  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  }, [turns, busy]);

  const startTopic = (tp: (typeof TOPICS)[number]) => {
    if (busy) return;
    setTopic(tp);
    // The chart data goes in once, as the thread's context; the opening turn is just a short request.
    thread.start(
      promptFor(chart, tp.id, replyLang, here),
      { role: 'user', content: replyLang === 'ta' ? `என் ${tp.ta} பலனைத் தெளிவாகச் சொல்லுங்கள்.` : `Give me my ${tp.en} reading.`, label: `${tp.emoji} ${title(tp)}` },
      title(tp)
    );
  };

  const send = (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setDraft('');
    if (turns.length === 0) {
      setTopic(null);
      thread.start(promptFor(chart, 'general', replyLang, here), { role: 'user', content: q, label: q }, q);
    } else {
      thread.ask(q);
    }
  };

  const reset = () => {
    thread.reset();
    setTopic(null);
  };

  const phrases = [
    t('லக்னத்தைப் பார்க்கிறது…', 'Reading your lagna…'),
    t('பாவ அதிபதிகளை எடைபோடுகிறது…', 'Weighing the house lords…'),
    t('நடப்பு தசையைப் பார்க்கிறது…', 'Checking the running dasha…'),
    t('யோகங்களைத் தேடுகிறது…', 'Looking for yogas…'),
    t('எளிமையாக எழுதுகிறது…', 'Writing it in plain words…'),
  ];

  const subtitle = testing
    ? t('சோதனை முறை · மாதிரி பதில்கள்', 'Test mode · sample replies')
    : live
      ? `${PROVIDER_DEFAULTS[config.provider].label} · ${config.model.trim() || PROVIDER_DEFAULTS[config.provider].model}`
      : t('அமைக்கப்படவில்லை', 'Not set up');

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.bar, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')} style={styles.barBtn}>
          <ChevronLeft size={26} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('AI ஜோதிடம்', 'AI Jyotish')}</Text>
          <View style={styles.subRow}>
            <View style={[styles.dot, { backgroundColor: testing ? theme.amber : live ? theme.green : theme.textMuted }]} />
            <Text style={[styles.sub, { color: testing ? theme.amber : theme.textMuted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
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
            <View style={[styles.emptyBadge, { backgroundColor: theme.accentBlueSoft }]}>
              <Bot size={26} color={theme.accentBlue} strokeWidth={1.9} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{t('முதலில் AI-ஐ இணைக்கவும்', 'Connect an AI first')}</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('அமைப்புகளில் API key-ஐச் சேமிக்கவும் (அல்லது சோதனை முறையை இயக்கவும்).', 'Save an API key in Settings (or turn on Testing mode to preview this screen).')}
            </Text>
            <PressScale onPress={() => router.push('/settings' as Href)} scaleTo={0.97}>
              <View style={[styles.cta, { backgroundColor: theme.textPrimary }]}>
                <Text style={[styles.ctaText, { color: theme.bgCanvas }]}>{t('அமைப்புகளைத் திற', 'Open Settings')}</Text>
              </View>
            </PressScale>
            <Pressable onPress={() => router.push('/ai-prompt' as Href)} accessibilityRole="button" style={styles.altLink}>
              <Text style={[styles.altText, { color: theme.accentBlue }]}>{t('அல்லது prompt-ஐ நகலெடுத்து வேறு AI-யில் ஒட்டவும்', 'Or copy a prompt into any AI app instead')}</Text>
            </Pressable>
          </View>
        ) : turns.length === 0 ? (
          <Reveal style={{ gap: 18 }}>
            <LinearGradient colors={skyColors('Ju')} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.hero}>
              <SkyCardBackground planet="Ju" />
              <View style={{ flex: 1 }}>
                <Text style={styles.heroName} numberOfLines={1}>
                  {chart.input.name}
                </Text>
                <Text style={styles.heroMeta} numberOfLines={1}>
                  {lang === 'ta' ? `${chart.ascendant.ta} லக்னம் · ${chart.moonSign.ta} ராசி · ${chart.nakshatra.ta}` : `${chart.ascendant.en} lagna · ${chart.moonSign.en} moon · ${chart.nakshatra.en}`}
                </Text>
              </View>
              <Text style={{ fontSize: 28 }}>🔮</Text>
            </LinearGradient>
            <View style={{ gap: 3 }}>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>{t('எதைப் பற்றிய பலன்?', 'Choose a reading')}</Text>
              <Text style={[styles.sectionHint, { color: theme.textMuted }]}>{t('உங்கள் ஜாதகத் தரவுடன் முழு பலன் கிடைக்கும்; பிறகு தொடர்ந்து கேட்கலாம்.', 'You get a full reading from your chart data, then can keep asking.')}</Text>
            </View>
            <View style={styles.grid}>
              {TOPICS.map((tp) => (
                <View key={tp.id} style={styles.cell}>
                  <PressScale onPress={() => startTopic(tp)} scaleTo={0.96}>
                    <View style={[styles.tile, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                      <View style={[styles.tileBadge, { backgroundColor: theme.accentBlueSoft }]}>
                        <Text style={styles.tileEmoji}>{tp.emoji}</Text>
                      </View>
                      <Text style={[styles.tileTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                        {title(tp)}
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
                <Reveal key={i} distance={10}>
                  <AnswerCard text={m.content} label={topic && i === 1 ? `${topic.emoji} ${title(topic)}` : undefined} sample={testing} />
                </Reveal>
              )
            )}
            {busy ? <Thinking phrases={phrases} /> : null}
            {error ? (
              <View style={[styles.errBox, { borderColor: theme.rose }]}>
                <Text style={[styles.err, { color: theme.rose }]}>{error}</Text>
                <Pressable onPress={thread.retry} accessibilityRole="button" style={styles.retry}>
                  <RotateCcw size={14} color={theme.textPrimary} />
                  <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{t('மீண்டும் முயல்', 'Try again')}</Text>
                </Pressable>
              </View>
            ) : null}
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
        <View style={[styles.composer, { borderTopColor: theme.border, backgroundColor: theme.bgCanvas, paddingBottom: Math.max(insets.bottom, 10) }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholder={turns.length ? t('மேலும் கேளுங்கள்…', 'Ask a follow-up…') : t('அல்லது உங்கள் கேள்வியை எழுதுங்கள்…', 'Or type your own question…')}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary, backgroundColor: theme.bgSurface, borderColor: theme.border }]}
          />
          {busy ? (
            <Pressable onPress={thread.stop} accessibilityRole="button" accessibilityLabel={t('நிறுத்து', 'Stop')} style={[styles.send, { backgroundColor: theme.textPrimary }]}>
              <Square size={15} color={theme.bgCanvas} fill={theme.bgCanvas} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => send(draft)}
              disabled={!draft.trim()}
              accessibilityRole="button"
              accessibilityLabel={t('அனுப்பு', 'Send')}
              style={[styles.send, { backgroundColor: draft.trim() ? theme.accentBlue : theme.bgSubtle }]}
            >
              <ArrowUp size={20} color={draft.trim() ? '#FFF' : theme.textMuted} strokeWidth={2.6} />
            </Pressable>
          )}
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
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  sub: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  sectionHint: { fontSize: 12.5, lineHeight: 18 },
  emptyBadge: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  altLink: { minHeight: 44, justifyContent: 'center' },
  altText: { fontSize: 13, fontWeight: '700' },
  body: { padding: 14, gap: 10, flexGrow: 1 },
  hero: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' },
  heroName: { color: '#FFF', fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  heroMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '31.4%' },
  tile: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 22, paddingHorizontal: 8, paddingVertical: 14, gap: 8, alignItems: 'center', minHeight: 104 },
  tileBadge: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tileEmoji: { fontSize: 22 },
  tileTitle: { fontSize: 12.5, fontWeight: '800', textAlign: 'center', lineHeight: 16 },
  empty: { borderWidth: 1, borderRadius: 20, padding: 20, gap: 10 },
  emptyTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  emptyText: { fontSize: 13.5, lineHeight: 20 },
  cta: { minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  ctaText: { fontSize: 15, fontWeight: '800' },
  topicPill: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '88%', borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 9 },
  err: { fontSize: 13, fontWeight: '600', lineHeight: 19 },
  errBox: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  followRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  follow: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
