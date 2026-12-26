import AsyncStorage from '@react-native-async-storage/async-storage';
import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import { ArrowUp, Bookmark, Bot, ChevronLeft, History, Plus, RotateCcw, Settings2, Square, Trash2 } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { isAiEnabled, isAiReady, PROVIDER_DEFAULTS, useAiConfig } from '../src/services/aiConfig';
import { deleteConversation, readConversations, saveConversation, type Conversation } from '../src/services/aiHistory';
import { useAiThread, type ThreadSnapshot } from '../src/components/ai/useAiThread';
import { AnswerCard } from '../src/components/ai/AnswerCard';
import { ConfirmSheet } from '../src/components/ConfirmSheet';
import { Thinking } from '../src/components/ai/Thinking';
import { AiFocus, buildTopicReadingPackets, classifyReadingTopics, inferReadingTopics } from '../src/vedic/exportText';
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
function promptFor(chart: FullChartResult, focus: AiFocus | AiFocus[], reply: 'ta' | 'en', here: { lat: number; lng: number; timezone: string; label: string }, question = '') {
  const packets = buildTopicReadingPackets(chart, { focus, reply, question, here });
  if (packets.length === 1 || chart.input.unknownTime) {
    if (packets.length === 1) return packets[0].text;
    return '# VEDIC READING — BIRTH TIME UNKNOWN\n' + packets.map((packet) => packet.text).join('\n\n');
  }
  return 'Multiple topics: keep each topic linked only to its own evidence. Answer them in the given order.\n\n'
    + packets.map((packet) => packet.text.replace(/^- ONLY ONE TOPIC WAS CHOSEN:.*\n/m, '')).join('\n\n');
}

/** A clearly labelled UI example; never pretend to interpret a real chart in test mode. */
function sampleReply(topicTitle: string, lang: 'ta' | 'en') {
  if (lang === 'ta') return [
    '## ' + topicTitle + ' · மாதிரி',
    'இது வடிவத்தைக் காட்டும் மாதிரி மட்டும். எந்த AI சேவைக்கும் தகவல் அனுப்பப்படவில்லை.',
    '## சாதகமானவை',
    '- தொடர்ச்சியான முயற்சி நல்ல முன்னேற்றத்தைக் கொடுக்கலாம்.',
    '## கவனிக்க வேண்டியவை',
    '- அவசர முடிவுகளைத் தவிர்க்கலாம்.',
  ].join('\n');
  return [
    '## ' + topicTitle + ' · sample',
    'This only shows the layout. Nothing was sent to an AI service.',
    '## Favourable tendencies',
    '- Steady effort could support progress.',
    '## Cautions',
    '- Avoid a rushed decision.',
  ].join('\n');
}

/** In-app AI astrologer: pick a life area for a full reading, then keep asking, all inside the app. */
export default function AiChatScreen() {
  const { activeInput } = useVinnoli();
  return <AiChatForProfile key={activeInput.id} profileId={activeInput.id} />;
}

function AiChatForProfile({ profileId }: { profileId: string }) {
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
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<Conversation[]>([]);
  const [historyStatus, setHistoryStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [sessionSample, setSessionSample] = useState<boolean | null>(null);
  const session = useRef<{ id: string; sample: boolean } | null>(null);
  const sessionLocked = sessionSample !== null && (!enabled || sessionSample !== testing);

  function persist(snapshot: ThreadSnapshot) {
    if (!session.current) session.current = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, sample: testing };
    const record = { ...snapshot, ...session.current, updated: Date.now() };
    setSessionSample(record.sample);
    void saveConversation(profileId, record).catch(() => {
      Alert.alert(t('உரையாடலைச் சேமிக்க முடியவில்லை', 'Could not save the conversation'));
    });
  }

  const thread = useAiThread(config, (ttl) => sampleReply(ttl, replyLang), replyLang, persist);

  async function openHistory() {
    setShowSaved(false);
    setShowHistory(true);
    setHistoryStatus('loading');
    try {
      setHistory(await readConversations(profileId));
      setHistoryStatus('idle');
    } catch {
      setHistoryStatus('error');
    }
  }

  function resumeConversation(record: Conversation) {
    session.current = { id: record.id, sample: record.sample };
    setSessionSample(record.sample);
    setTopic(null);
    setDraft('');
    thread.resume(record);
    setShowHistory(false);
  }

  async function removeConversation(record: Conversation) {
    setPendingDelete(null);
    if (session.current?.id === record.id) reset();
    try {
      await deleteConversation(profileId, record.id);
      setHistory(old => old.filter(item => item.id !== record.id));
    } catch {
      setHistoryStatus('error');
    }
  }
  const { turns, busy, error } = thread;
  const savedKey = `vinnoli_ai_saved_${profileId}`;
  const [saved, setSaved] = useState<{ text: string; label?: string }[] | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const saving = useRef(false);
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(savedKey).then(value => {
      const stored: unknown = value ? JSON.parse(value) : [];
      if (active) setSaved(Array.isArray(stored) ? stored.filter(item => typeof item?.text === 'string' &&
        (item.label === undefined || typeof item.label === 'string')) : []);
    }).catch(() => {
      if (active) setSaved(null);
    });
    return () => { active = false; };
  }, [savedKey]);

  async function bookmark(text: string, label?: string) {
    if (!saved || saving.current) return;
    const next = saved.some(item => item.text === text)
      ? saved.filter(item => item.text !== text)
      : [{ text, label }, ...saved];
    saving.current = true;
    try {
      await AsyncStorage.setItem(savedKey, JSON.stringify(next));
      setSaved(next);
    } catch {
      Alert.alert(t('பதிலைச் சேமிக்க முடியவில்லை', 'Could not save the answer'));
    } finally {
      saving.current = false;
    }
  }


  useEffect(() => {
    if (!turns.length || showSaved || showHistory) return;
    const handle = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(handle);
  }, [turns, busy, showSaved, showHistory]);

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
    if (!q || busy || sessionLocked) return;
    setDraft('');
    if (turns.length === 0) {
      setTopic(null);
      thread.start(promptFor(chart, inferReadingTopics(q), replyLang, here, q), { role: 'user', content: q, label: q }, q);
    } else {
      const explicitTopics = classifyReadingTopics(q);
      thread.ask(q, explicitTopics.length ? promptFor(chart, explicitTopics, replyLang, here, q) : undefined);
    }
  };

  const reset = () => {
    thread.reset();
    session.current = null;
    setSessionSample(null);
    setTopic(null);
    setDraft('');
    setShowHistory(false);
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
      <View style={[pageStyles.column, styles.bar, { borderBottomColor: theme.border }]}>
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
        <Pressable disabled={busy} onPress={() => showHistory ? setShowHistory(false) : void openHistory()} accessibilityRole="button"
          accessibilityLabel={t('உரையாடல் வரலாறு', 'Conversation history')} accessibilityState={{ selected: showHistory }} style={styles.barBtn}>
          <History size={21} color={showHistory ? theme.accentBlue : theme.textMuted} />
        </Pressable>
        {!showHistory && saved && (
          <Pressable onPress={() => setShowSaved(value => !value)} accessibilityRole="button" accessibilityState={{ selected: showSaved }}
            accessibilityLabel={showSaved ? t('உரையாடலுக்குத் திரும்பு', 'Return to chat') : t('சேமித்த பதில்கள்', 'Saved answers')} style={styles.barBtn}>
            <Bookmark size={20} color={showSaved ? theme.accentBlue : theme.textMuted} fill={showSaved ? theme.accentBlue : 'none'} />
          </Pressable>
        )}
        {!showSaved && !showHistory && turns.length > 0 ? (
          <Pressable onPress={reset} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('புதிய பலன்', 'New reading')} style={styles.barBtn}>
            <Plus size={22} color={theme.textPrimary} />
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.push('/settings' as Href)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('அமைப்புகள்', 'Settings')} style={styles.barBtn}>
          <Settings2 size={20} color={theme.textMuted} />
        </Pressable>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={[pageStyles.column, styles.body]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {showHistory ? (
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={{ color: theme.textPrimary, fontSize: 21, fontWeight: '800' }}>{t('உரையாடல் வரலாறு', 'Conversation history')}</Text>
            <Text style={{ color: theme.textMuted }}>{chart.input.name}</Text>
            {historyStatus !== 'idle' ? (
              <Text accessibilityLiveRegion="polite" style={{ color: theme.textMuted }}>{historyStatus === 'loading'
                ? t('ஏற்றுகிறது…', 'Loading…')
                : t('வரலாற்றைத் திறக்க முடியவில்லை. மீண்டும் முயலவும்.', 'Could not load history. Close and reopen to retry.')}</Text>
            ) : history.length === 0 ? (
              <Text style={{ color: theme.textMuted }}>{t('இன்னும் உரையாடல்கள் இல்லை', 'No conversations yet')}</Text>
            ) : history.map(record => (
              <View key={record.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 18, backgroundColor: theme.bgSurface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.border }}>
                <Pressable accessibilityRole="button" onPress={() => resumeConversation(record)} style={{ flex: 1, minHeight: 56, padding: 14, gap: 4 }}>
                  <Text style={{ color: theme.textPrimary, fontSize: 16, fontWeight: '700' }} numberOfLines={2}>{record.title}</Text>
                  <Text style={{ color: theme.textMuted }}>{new Date(record.updated).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN')} · {record.turns.length} {t('செய்திகள்', 'messages')}{record.sample ? t(' · மாதிரி', ' · Test') : ''}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={t('உரையாடலை நீக்கு', 'Delete conversation')} onPress={() => setPendingDelete(record)}
                  style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <Trash2 size={18} color={theme.rose} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : showSaved ? (
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 20 }}>{t('சேமித்த பதில்கள்', 'Saved answers')}</Text>
            {saved?.length === 0 && <Text style={{ color: theme.textMuted }}>{t('இன்னும் பதில்கள் சேமிக்கப்படவில்லை', 'No saved answers yet')}</Text>}
            {saved?.map(item => (
              <AnswerCard key={item.text} text={item.text} label={item.label} bookmarked onBookmark={() => bookmark(item.text)} />
            ))}
          </View>
        ) : !loaded ? null : !enabled && !turns.length ? (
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
                  <AnswerCard text={m.content} label={topic && i === 1 ? `${topic.emoji} ${title(topic)}` : undefined} sample={sessionSample ?? testing}
                    bookmarked={saved?.some(item => item.text === m.content)}
                    onBookmark={saved && !(sessionSample ?? testing) ? () => bookmark(m.content, topic ? title(topic) : undefined) : undefined} />
                </Reveal>
              )
            )}
            {busy ? <Thinking phrases={phrases} /> : null}
            {!sessionLocked && !busy && (error || turns.at(-1)?.role === 'user') ? (
              <View style={[styles.errBox, { borderColor: theme.rose }]}>
                <Text style={[styles.err, { color: theme.rose }]}>{error}</Text>
                <Pressable onPress={thread.retry} accessibilityRole="button" style={styles.retry}>
                  <RotateCcw size={14} color={theme.textPrimary} />
                  <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{t('மீண்டும் முயல்', 'Try again')}</Text>
                </Pressable>
              </View>
            ) : null}
            {sessionLocked && <Text style={{ color: theme.textMuted }}>{t('தொடர, இந்த உரையாடலுக்கான AI முறையை இயக்கவும்.', 'Enable the AI mode used for this conversation to continue.')}</Text>}
            {!sessionLocked && !busy && turns.length > 0 && turns[turns.length - 1].role === 'assistant' ? (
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

      <ConfirmSheet visible={!!pendingDelete} icon={Trash2} title={t('உரையாடலை நீக்கவா?', 'Delete conversation?')}
        message={pendingDelete?.title ?? ''} confirmLabel={t('நீக்கு', 'Delete')} cancelLabel={t('வேண்டாம்', 'Cancel')}
        onCancel={() => setPendingDelete(null)} onConfirm={() => { if (pendingDelete) void removeConversation(pendingDelete); }} />
      {enabled && !showSaved && !showHistory && !sessionLocked ? (
        <View style={[pageStyles.column, styles.composer, { borderTopColor: theme.border, backgroundColor: theme.bgCanvas, paddingBottom: Math.max(insets.bottom, 10) }]}>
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
  barBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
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
