import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bookmark, Check, Copy, Share2, Sparkles } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoliAppearance } from '../../context/AppContext';
import { Markdown } from './Markdown';

/** One AI reply, set on a themed card with a small header and a copy action. */
export const AnswerCard = React.memo(function AnswerCard({ text, label, sample, bookmarked, onBookmark }: { text: string; label?: string; sample?: boolean; bookmarked?: boolean; onBookmark?: () => void }) {
  const { theme, t } = useVinnoliAppearance();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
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
        {onBookmark && (
          <Pressable onPress={onBookmark} accessibilityRole="button" accessibilityState={{ selected: bookmarked }}
            accessibilityLabel={bookmarked ? t('சேமிப்பை நீக்கு', 'Remove saved answer') : t('பதிலைச் சேமி', 'Save answer')} style={styles.copy}>
            <Bookmark size={17} color={theme.accentBlue} fill={bookmarked ? theme.accentBlue : 'none'} />
          </Pressable>
        )}
        <Pressable onPress={() => Share.share({ message: text }).catch(() => Alert.alert(t('பகிர முடியவில்லை', 'Could not share')))}
          accessibilityRole="button" accessibilityLabel={t('பகிர்', 'Share answer')} style={styles.copy}>
          <Share2 size={17} color={theme.textMuted} />
        </Pressable>
        <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel={t('நகலெடு', 'Copy')} style={styles.copy}>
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
  copy: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  rule: { height: StyleSheet.hairlineWidth },
});
