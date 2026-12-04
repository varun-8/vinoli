import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Sparkles } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import { Markdown } from './Markdown';

/** One AI reply, set on a themed card with a small header and a copy action. */
export const AnswerCard = React.memo(function AnswerCard({ text, label, sample }: { text: string; label?: string; sample?: boolean }) {
  const { theme, t } = useVinnoli();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = async () => {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return (
    <View style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: theme.accentBlueSoft }]}>
          <Sparkles size={14} color={theme.accentBlue} />
        </View>
        <Text style={[styles.label, { color: theme.textMuted }]} numberOfLines={1}>
          {label ?? t('AI பலன்', 'AI reading')}
          {sample ? `  ·  ${t('மாதிரி', 'sample')}` : ''}
        </Text>
        <Pressable onPress={copy} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('நகலெடு', 'Copy')} style={styles.copy}>
          {copied ? <Check size={16} color={theme.green} strokeWidth={2.6} /> : <Copy size={16} color={theme.textMuted} />}
        </Pressable>
      </View>
      <View style={[styles.rule, { backgroundColor: theme.border }]} />
      <Markdown text={text} />
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 20, padding: 14, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  copy: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  rule: { height: StyleSheet.hairlineWidth },
});
