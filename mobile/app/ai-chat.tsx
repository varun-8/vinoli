import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import { ArrowUp, ChevronLeft, Settings2, Trash2 } from 'lucide-react-native';
import { useVinnoli } from '../src/context/AppContext';
import { askAi, ChatTurn, isAiReady, PROVIDER_DEFAULTS, useAiConfig } from '../src/services/aiConfig';
import { buildChartJson } from '../src/vedic/chartJson';
import { PressScale } from '../src/components/ui';

const SUGGESTIONS: [string, string][] = [
  ['என் தொழில் எப்படி இருக்கும்?', 'How will my career go?'],
  ['நடப்பு தசை என்ன சொல்கிறது?', 'What does my current dasha indicate?'],
  ['திருமண காலம் எப்போது?', 'When is a good time for marriage?'],
  ['என் பலமும் பலவீனமும் என்ன?', 'What are my strengths and weak points?'],
];

/** Ask questions straight to an AI the user configured in Settings, seeded with the active chart as JSON. */
export default function AiChatScreen() {
  const { theme, t, lang, chart } = useVinnoli();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { config, loaded } = useAiConfig();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const abort = useRef<AbortController | null>(null);

  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const system = useMemo(
    () =>
      [
        'You are a careful Tamil/Vedic astrology assistant. Answer only from the chart data below plus standard Jyotish principles.',
        `Reply in ${lang === 'ta' ? 'Tamil' : 'English'} unless the user writes in another language. Be concise and practical; say when something is uncertain, and never state medical, legal or financial outcomes as certain.`,
        'CHART DATA (JSON):',
        buildChartJson(chart),
      ].join('\n'),
    [chart, lang]
  );

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  }, [turns, busy]);

  const ready = isAiReady(config);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy || !ready) return;
    const next: ChatTurn[] = [...turns, { role: 'user', content: q }];
    setTurns(next);
    setDraft('');
    setError('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      const answer = await askAi(config, system, next, abort.current.signal);
      setTurns([...next, { role: 'assistant', content: answer }]);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const model = config.model.trim() || PROVIDER_DEFAULTS[config.provider].model;

  return (
    <KeyboardAvoidingView style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.bar, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('பின்', 'Back')} style={styles.barBtn}>
          <ChevronLeft size={24} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('AI உடன் கேள்', 'Ask AI')}</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
            {chart.input.name} · {ready ? `${PROVIDER_DEFAULTS[config.provider].label}${model ? ` · ${model}` : ''}` : t('அமைக்கப்படவில்லை', 'not set up')}
          </Text>
        </View>
        {turns.length > 0 ? (
          <Pressable onPress={() => { abort.current?.abort(); setTurns([]); setError(''); setBusy(false); }} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('உரையாடலை அழி', 'Clear chat')} style={styles.barBtn}>
            <Trash2 size={19} color={theme.textMuted} />
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.push('/settings' as Href)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('அமைப்புகள்', 'Settings')} style={styles.barBtn}>
          <Settings2 size={20} color={theme.textMuted} />
        </Pressable>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!loaded ? null : !ready ? (
          <View style={[styles.empty, { borderColor: theme.border }]}>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{t('முதலில் AI-ஐ இணைக்கவும்', 'Connect an AI first')}</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('அமைப்புகளில் உங்கள் API key அல்லது சர்வர் முகவரியைச் சேர்க்கவும். key இந்தச் சாதனத்திலேயே பாதுகாப்பாக இருக்கும்.', 'Add your API key or endpoint in Settings. The key stays in this device’s secure storage.')}
            </Text>
            <PressScale onPress={() => router.push('/settings' as Href)} scaleTo={0.97}>
              <View style={[styles.cta, { backgroundColor: theme.textPrimary }]}>
                <Text style={[styles.ctaText, { color: theme.bgCanvas }]}>{t('அமைப்புகளைத் திற', 'Open Settings')}</Text>
              </View>
            </PressScale>
          </View>
        ) : turns.length === 0 ? (
          <View style={{ gap: 10 }}>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>{t('உங்கள் ஜாதகத்தைப் பற்றி கேளுங்கள்', 'Ask about your chart')}</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('இந்த ஜாதகத்தின் விவரங்கள் முன்பே AI-க்கு அனுப்பப்படும்.', 'This chart’s data is sent along with your question, so you don’t need to explain it.')}
            </Text>
            {SUGGESTIONS.map(([ta, en]) => (
              <Pressable key={en} onPress={() => send(lang === 'ta' ? ta : en)} accessibilityRole="button" style={[styles.suggest, { borderColor: theme.border }]}>
                <Text style={{ color: theme.textPrimary, fontSize: 14, fontWeight: '600' }}>{t(ta, en)}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          turns.map((m, i) => (
            <View key={i} style={[styles.bubble, m.role === 'user' ? { alignSelf: 'flex-end', backgroundColor: theme.textPrimary } : { alignSelf: 'flex-start', backgroundColor: theme.bgSurface, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }]}>
              <Text selectable style={{ color: m.role === 'user' ? theme.bgCanvas : theme.textPrimary, fontSize: 15, lineHeight: 22 }}>
                {m.content}
              </Text>
            </View>
          ))
        )}
        {busy ? (
          <View style={[styles.bubble, { alignSelf: 'flex-start', backgroundColor: theme.bgSurface, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth }]}>
            <ActivityIndicator size="small" color={theme.textMuted} />
          </View>
        ) : null}
        {error ? <Text style={[styles.err, { color: theme.rose }]}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.composer, { borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          editable={ready}
          multiline
          placeholder={t('உங்கள் கேள்வி…', 'Your question…')}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { color: theme.textPrimary, backgroundColor: theme.bgSubtle }]}
        />
        <Pressable
          onPress={() => send(draft)}
          disabled={!ready || busy || !draft.trim()}
          accessibilityRole="button"
          accessibilityLabel={t('அனுப்பு', 'Send')}
          style={[styles.send, { backgroundColor: theme.textPrimary, opacity: !ready || busy || !draft.trim() ? 0.3 : 1 }]}
        >
          <ArrowUp size={20} color={theme.bgCanvas} strokeWidth={2.6} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  barBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  body: { padding: 16, gap: 12, flexGrow: 1 },
  empty: { borderWidth: 1, borderRadius: 20, padding: 20, gap: 10 },
  emptyTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  emptyText: { fontSize: 14, lineHeight: 21 },
  cta: { minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  ctaText: { fontSize: 15, fontWeight: '800' },
  suggest: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 },
  bubble: { maxWidth: '88%', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12 },
  err: { fontSize: 13, fontWeight: '600', lineHeight: 19 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 46, maxHeight: 130, borderRadius: 23, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
