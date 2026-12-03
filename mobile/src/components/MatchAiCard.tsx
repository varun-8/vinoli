import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { Baby, CalendarClock, Check, ChevronDown, Coins, Copy, Flower2, Heart, HeartPulse, RotateCcw, Send, Sparkles } from 'lucide-react-native';
import { Text, TextInput } from './AppText';
import { useVinnoli } from '../context/AppContext';
import { PressScale } from './ui';

type IconType = React.ComponentType<{ size?: number; color?: string }>;

/** Quick doubts a couple often has; tapping one adds it to the question box. */
const DOUBTS: { ta: string; en: string; qTa: string; qEn: string }[] = [
  { ta: 'உடல் பொருத்தம்', en: 'Physical compatibility', qTa: 'எங்கள் உடல் பொருத்தம் உண்மையில் எப்படி இருக்கும்? சிறந்த நேரம் எது? ஒவ்வொருவருக்கும் என்ன பிடிக்கும்?', qEn: 'How will our physical compatibility really be, when is the best time, and what does each of us like?' },
  { ta: 'குழந்தை பாக்கியம்', en: 'Children', qTa: 'குழந்தை பாக்கியம் எப்போது, எந்தத் தடையும் உண்டா?', qEn: 'When are children likely, and are there any obstacles?' },
  { ta: 'திருமண நேரம்', en: 'Timing', qTa: 'திருமணம் இப்போது செய்யலாமா, காத்திருக்க வேண்டுமா?', qEn: 'Is now a good time to marry, or should we wait?' },
  { ta: 'ஆரோக்கியம்', en: 'Health', qTa: 'இருவரின் ஆரோக்கியத்தில் கவனிக்க வேண்டியவை என்ன?', qEn: 'What should each of us watch in our health?' },
  { ta: 'பணம் & குடும்பம்', en: 'Money & family', qTa: 'பணம், குடும்ப உறவுகள் எப்படி இருக்கும்?', qEn: 'How will money and family relations go?' },
];

const TOPICS: [string, string, IconType][] = [
  ['புரிதல்', 'Understanding', Heart],
  ['உடல் பொருத்தம்', 'Physical', Flower2],
  ['குழந்தை', 'Children', Baby],
  ['பொருளாதாரம்', 'Money', Coins],
  ['ஆரோக்கியம்', 'Health', HeartPulse],
  ['சிறந்த ஆண்டுகள்', 'Best years', CalendarClock],
];

/**
 * "Ask an AI" card for a finished match. `build(question)` returns the chart-based prompt with the couple's own
 * doubt folded in; the final text can also be edited by hand before it is copied or shared.
 */
export function MatchAiCard({ build, title, physical = false }: { build: (question: string) => string; title: string; physical?: boolean }) {
  const { theme, t, lang } = useVinnoli();
  const [question, setQuestion] = useState('');
  const [edited, setEdited] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glow = useRef(new Animated.Value(0)).current;

  const generated = useMemo(() => build(question), [build, question]);
  const doubts = physical ? DOUBTS : DOUBTS.filter((d) => d.en !== 'Physical compatibility');
  const topics = physical ? TOPICS : TOPICS.filter(([, en]) => en !== 'Physical');
  const prompt = edited ?? generated;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [glow]);

  const changeQuestion = (q: string) => {
    setQuestion(q);
    setEdited(null); // a new doubt rebuilds the prompt
  };
  const addDoubt = (d: (typeof DOUBTS)[number]) => {
    const line = lang === 'ta' ? d.qTa : d.qEn;
    if (question.includes(line)) return;
    changeQuestion(question.trim() ? `${question.trim()}\n${line}` : line);
  };

  const copy = async () => {
    await Clipboard.setStringAsync(prompt);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <LinearGradient colors={['#10213F', '#1B3A6B', '#2A5FA8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <Animated.View pointerEvents="none" style={[styles.halo, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.7] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] }) }] }]} />
      <View style={styles.head}>
        <View style={styles.icon}>
          <Sparkles size={20} color="#FFE9A8" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>{t('AI பகுப்பாய்வு', 'AI SECOND OPINION')}</Text>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
        </View>
      </View>
      <Text style={styles.body}>
        {t(
          'இருவரின் ஜாதகத்தின் அடிப்படையில் தயாரான ப்ராம்ப்ட். உங்கள் AI உதவியாளரில் ஒட்டினால், திருமணத்திற்குப் பின் வாழ்க்கை எப்படிச் செல்லும் என்பதை எளிய மொழியில் சொல்லும்.',
          'Built from both birth charts. Paste it into your AI assistant and it will describe, in plain words, how married life is likely to go.'
        )}
      </Text>

      <View style={styles.topics}>
        {topics.map(([ta, en, I]) => (
          <View key={en} style={styles.topic}>
            <I size={12} color="#FFE9A8" />
            <Text style={styles.topicText}>{t(ta, en)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>{t('உங்கள் சந்தேகம் (விருப்பம்)', 'Your doubt (optional)')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.doubtRow}>
          {doubts.map((d) => (
            <Pressable key={d.en} onPress={() => addDoubt(d)} style={styles.doubt} accessibilityRole="button">
              <Text style={styles.doubtText}>+ {t(d.ta, d.en)}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          value={question}
          onChangeText={changeQuestion}
          multiline
          placeholder={t('உங்கள் கேள்வியை எழுதுங்கள்… ப்ராம்ப்டில் சேர்க்கப்படும்', 'Type your question… it is added to the prompt')}
          placeholderTextColor="rgba(255,255,255,0.5)"
          style={styles.input}
        />
      </View>

      <View style={styles.actions}>
        <PressScale onPress={copy} scaleTo={0.97} style={{ flex: 1.3 }}>
          <View style={[styles.btn, { backgroundColor: copied ? theme.green : '#FFFFFF' }]}>
            {copied ? <Check size={18} color="#FFF" strokeWidth={3} /> : <Copy size={18} color="#1B3A6B" />}
            <Text style={[styles.btnText, { color: copied ? '#FFF' : '#1B3A6B' }]}>{copied ? t('நகலெடுத்தது', 'Copied') : t('நகலெடு', 'Copy prompt')}</Text>
          </View>
        </PressScale>
        <PressScale onPress={() => Share.share({ message: prompt, title }).catch(() => {})} scaleTo={0.97} style={{ flex: 1 }}>
          <View style={[styles.btn, styles.btnGhost]}>
            <Send size={17} color="#FFF" />
            <Text style={[styles.btnText, { color: '#FFF' }]}>{t('பகிர்', 'Share')}</Text>
          </View>
        </PressScale>
      </View>

      <Pressable onPress={() => setOpen((v) => !v)} style={styles.toggle} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={styles.toggleText}>{open ? t('மறை', 'Hide prompt') : t('ப்ராம்ப்டைப் பார்த்து திருத்து', 'Review & edit prompt')}</Text>
        <ChevronDown size={15} color="rgba(255,255,255,0.85)" style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>

      {open ? (
        <View style={styles.panel}>
          <View style={styles.editHead}>
            <Text style={styles.panelTitle}>{edited !== null ? t('திருத்தப்பட்டது', 'Edited by you') : t('தானாக உருவானது', 'Auto-generated')}</Text>
            {edited !== null ? (
              <Pressable onPress={() => setEdited(null)} style={styles.reset} accessibilityRole="button">
                <RotateCcw size={13} color="#FFE9A8" />
                <Text style={styles.resetText}>{t('மீட்டமை', 'Reset')}</Text>
              </Pressable>
            ) : null}
          </View>
          <TextInput value={prompt} onChangeText={setEdited} multiline scrollEnabled style={[styles.input, styles.promptInput]} textAlignVertical="top" />
          <Text style={styles.hint}>{t('நகலெடுக்கும் முன் எதை வேண்டுமானாலும் மாற்றலாம்.', 'Change anything here before copying.')}</Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, padding: 18, gap: 14, overflow: 'hidden' },
  halo: { position: 'absolute', right: -50, top: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: '#5AA5F4' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  kicker: { color: '#FFE9A8', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#FFF', fontSize: 17, fontWeight: '800', marginTop: 1 },
  body: { color: 'rgba(255,255,255,0.82)', fontSize: 13, lineHeight: 19 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  topicText: { color: 'rgba(255,255,255,0.92)', fontSize: 11.5, fontWeight: '700' },
  panel: { backgroundColor: 'rgba(0,0,0,0.26)', borderRadius: 18, padding: 12, gap: 10 },
  panelTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
  doubtRow: { gap: 8 },
  doubt: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  doubtText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  input: { color: '#FFF', fontSize: 13.5, lineHeight: 20, minHeight: 46, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  promptInput: { minHeight: 200, maxHeight: 320, fontSize: 12, lineHeight: 18 },
  editHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reset: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4 },
  resetText: { color: '#FFE9A8', fontSize: 12, fontWeight: '800' },
  hint: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 18, minHeight: 52, paddingHorizontal: 12 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  btnText: { fontSize: 15, fontWeight: '800' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 2 },
  toggleText: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontWeight: '700' },
});
