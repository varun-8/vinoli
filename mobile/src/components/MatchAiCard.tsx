import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { Baby, CalendarClock, Check, ChevronDown, Coins, Copy, Heart, HeartPulse, Send, Sparkles } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoli } from '../context/AppContext';
import { PressScale } from './ui';

/** "Ask an AI" card for a finished match: copy or share a ready prompt that asks whether the match works. */
export function MatchAiCard({ prompt, title }: { prompt: string; title: string }) {
  const { theme, t } = useVinnoli();
  const [copied, setCopied] = useState(false);
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glow = useRef(new Animated.Value(0)).current;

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
        {[
          [t('புரிதல்', 'Understanding'), Heart],
          [t('குழந்தை', 'Children'), Baby],
          [t('பொருளாதாரம்', 'Money'), Coins],
          [t('ஆரோக்கியம்', 'Health'), HeartPulse],
          [t('சிறந்த ஆண்டுகள்', 'Best years'), CalendarClock],
        ].map(([label, Icon]) => {
          const I = Icon as React.ComponentType<{ size?: number; color?: string }>;
          return (
            <View key={label as string} style={styles.topic}>
              <I size={12} color="#FFE9A8" />
              <Text style={styles.topicText}>{label as string}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        <PressScale onPress={copy} scaleTo={0.96} style={{ flex: 1 }}>
          <View style={[styles.btn, { backgroundColor: copied ? theme.green : '#FFFFFF' }]}>
            {copied ? <Check size={16} color="#FFF" strokeWidth={3} /> : <Copy size={16} color="#2A3270" />}
            <Text style={[styles.btnText, { color: copied ? '#FFF' : '#1B3A6B' }]}>{copied ? t('நகலெடுத்தது', 'Copied') : t('நகலெடு', 'Copy prompt')}</Text>
          </View>
        </PressScale>
        <PressScale onPress={() => Share.share({ message: prompt, title }).catch(() => {})} scaleTo={0.96} style={{ flex: 1 }}>
          <View style={[styles.btn, styles.btnGhost]}>
            <Send size={16} color="#FFF" />
            <Text style={[styles.btnText, { color: '#FFF' }]}>{t('பகிர்', 'Share')}</Text>
          </View>
        </PressScale>
      </View>

      <Pressable onPress={() => setShow((v) => !v)} style={styles.toggle} accessibilityRole="button" accessibilityState={{ expanded: show }}>
        <Text style={styles.toggleText}>{show ? t('ப்ராம்ப்டை மறை', 'Hide prompt') : t('ப்ராம்ப்டைப் பார்', 'Preview prompt')}</Text>
        <ChevronDown size={15} color="rgba(255,255,255,0.8)" style={{ transform: [{ rotate: show ? '180deg' : '0deg' }] }} />
      </Pressable>
      {show ? (
        <View style={styles.preview}>
          <Text style={styles.previewText}>{prompt}</Text>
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
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, minHeight: 48 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  btnText: { fontSize: 14, fontWeight: '800' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 2 },
  toggleText: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, fontWeight: '700' },
  preview: { backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 14, padding: 12 },
  previewText: { color: 'rgba(255,255,255,0.85)', fontSize: 11.5, lineHeight: 17 },
});
