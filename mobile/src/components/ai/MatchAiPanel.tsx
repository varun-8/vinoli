import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArrowUp, RotateCcw, Sparkles } from 'lucide-react-native';
import { Text, TextInput } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { isAiEnabled, isAiReady, useAiConfig } from '../../services/aiConfig';
import { MatchAiCard, DOUBTS } from '../MatchAiCard';
import { AnswerCard } from './AnswerCard';
import { useAiThread } from './useAiThread';
import { Thinking } from './Thinking';

const FOLLOW = [
  ['முதல் 5 ஆண்டுகள் எப்படி?', 'How will the first 5 years go?'],
  ['குழந்தை பாக்கியம் பற்றி?', 'What about children?'],
  ['என்ன பரிகாரம் செய்யலாம்?', 'What remedies help?'],
] as const;

/** Sample reply for testing mode. */
const sample = (title: string, lang: 'ta' | 'en') =>
  lang === 'ta'
    ? `## ${title}\n**முடிவு:** நன்று / கலப்பு (மாதிரி)\nஇது சோதனை முறையின் மாதிரி பதில்; எதுவும் AI-க்கு அனுப்பப்படவில்லை.\n- புரிதல் படிப்படியாக வளரும்\n- பணம், குடும்பம்: நிலையான முன்னேற்றம்\nஆதாரம்: மாதிரி மட்டும்`
    : `## ${title}\n**Verdict:** Good / Mixed (sample)\nThis is a built-in sample from testing mode; nothing was sent to any AI.\n- Understanding grows step by step\n- Money and family: steady progress\nBasis: sample only`;

function Panel({ build, title }: { build: (q: string) => string; title: string }) {
  const { theme, t, lang } = useVinnoli();
  const { config } = useAiConfig();
  const replyLang: 'ta' | 'en' = lang === 'ta' ? 'ta' : 'en';
  const thread = useAiThread(config, (ttl) => sample(ttl, replyLang));
  const [question, setQuestion] = useState('');
  const [draft, setDraft] = useState('');
  const testing = !isAiReady(config) && config.testMode;
  const started = thread.turns.length > 0;

  const read = () => {
    thread.start(
      build(question),
      { role: 'user', content: replyLang === 'ta' ? 'எங்கள் இணைந்த வாழ்க்கையின் பலனைச் சொல்லுங்கள்.' : 'Give our reading as a couple.', label: question.trim() || title },
      title
    );
  };
  const addDoubt = (d: (typeof DOUBTS)[number]) => {
    const line = lang === 'ta' ? d.qTa : d.qEn;
    if (!question.includes(line)) setQuestion((q) => (q.trim() ? `${q.trim()}\n${line}` : line));
  };
  const send = (q: string) => {
    if (!q.trim() || thread.busy) return;
    setDraft('');
    thread.ask(q);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: theme.accentBlueSoft }]}>
          <Sparkles size={16} color={theme.accentBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={2}>
            {title}
          </Text>
          <Text style={[styles.sub, { color: testing ? theme.amber : theme.textMuted }]}>
            {testing ? t('சோதனை முறை · மாதிரி பதில்', 'Test mode · sample replies') : t('இரு ஜாதகங்களும் AI-க்கு அனுப்பப்படும்', 'Both charts are read by the AI')}
          </Text>
        </View>
        {started ? (
          <Pressable onPress={thread.reset} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('புதிதாகத் தொடங்கு', 'Start over')}>
            <RotateCcw size={18} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {!started ? (
        <>
          <View style={styles.chips}>
            {DOUBTS.map((d) => (
              <Pressable key={d.en} onPress={() => addDoubt(d)} accessibilityRole="button" style={[styles.chip, { borderColor: theme.border }]}>
                <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '600' }}>{t(d.ta, d.en)}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            multiline
            placeholder={t('உங்கள் சந்தேகம் (விருப்பம்)…', 'Any specific doubt? (optional)')}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary, backgroundColor: theme.bgSubtle }]}
          />
          <Pressable onPress={read} accessibilityRole="button" style={[styles.cta, { backgroundColor: theme.textPrimary }]}>
            <Text style={{ color: theme.bgCanvas, fontSize: 15, fontWeight: '800' }}>{t('எங்கள் எதிர்காலத்தைப் படி', 'Read our future together')}</Text>
          </Pressable>
        </>
      ) : (
        <View style={{ gap: 12 }}>
          {thread.turns.map((m, i) =>
            m.role === 'assistant' ? (
              <AnswerCard key={i} text={m.content} sample={testing} />
            ) : i === 0 ? null : (
              <View key={i} style={[styles.user, { backgroundColor: theme.textPrimary }]}>
                <Text style={{ color: theme.bgCanvas, fontSize: 14.5, lineHeight: 21 }}>{m.label ?? m.content}</Text>
              </View>
            )
          )}
          {thread.busy ? (
            <>
              <Thinking phrases={[t('இரு ஜாதகங்களையும் படிக்கிறது…', 'Reading both charts…'), t('7ஆம் பாவங்களை ஒப்பிடுகிறது…', 'Comparing the 7th houses…'), t('தசைகளைப் பொருத்துகிறது…', 'Lining up the dashas…'), t('எளிமையாக எழுதுகிறது…', 'Writing it in plain words…')]} />
              <Pressable onPress={thread.stop} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
                <Text style={{ color: theme.textMuted, fontSize: 12.5, fontWeight: '700' }}>{t('நிறுத்து', 'Stop')}</Text>
              </Pressable>
            </>
          ) : null}
          {thread.error ? (
            <View style={{ gap: 6 }}>
              <Text style={{ color: theme.rose, fontSize: 13, fontWeight: '600', lineHeight: 19 }}>{thread.error}</Text>
              <Pressable onPress={thread.retry} accessibilityRole="button">
                <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{t('மீண்டும் முயல்', 'Try again')}</Text>
              </Pressable>
            </View>
          ) : null}
          {!thread.busy && thread.turns[thread.turns.length - 1]?.role === 'assistant' ? (
            <>
              <View style={styles.chips}>
                {FOLLOW.map(([ta, en]) => (
                  <Pressable key={en} onPress={() => send(lang === 'ta' ? ta : en)} accessibilityRole="button" style={[styles.chip, { borderColor: theme.border }]}>
                    <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '600' }}>{t(ta, en)}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.composer}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                  placeholder={t('மேலும் கேளுங்கள்…', 'Ask a follow-up…')}
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { flex: 1, color: theme.textPrimary, backgroundColor: theme.bgSubtle }]}
                />
                <Pressable onPress={() => send(draft)} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel={t('அனுப்பு', 'Send')} style={[styles.send, { backgroundColor: theme.textPrimary, opacity: draft.trim() ? 1 : 0.3 }]}>
                  <ArrowUp size={20} color={theme.bgCanvas} strokeWidth={2.6} />
                </Pressable>
              </View>
            </>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** In-app AI reading of a match when an AI key (or testing mode) is set; otherwise the copy-prompt card. */
export function MatchAiSwitch({ build, title }: { build: (q: string) => string; title: string }) {
  const { config, loaded } = useAiConfig();
  if (!loaded) return null;
  return isAiEnabled(config) ? <Panel build={build} title={title} /> : <MatchAiCard build={build} title={title} />;
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15.5, fontWeight: '800', lineHeight: 21 },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8 },
  input: { minHeight: 48, maxHeight: 130, borderRadius: 16, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 13, fontSize: 15 },
  cta: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  user: { alignSelf: 'flex-end', maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
