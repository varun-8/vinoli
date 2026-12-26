import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoliAppearance } from '../../context/AppContext';
import { Card } from '../ui';
import type { AttentionItem } from '../../vedic/poruthamSummary';

const MAX_SHOWN = 5;

/** Leads the porutham list: the weak points of the match, worst first, each with its one-line reason. */
export function AttentionCard({ items }: { items: AttentionItem[] }) {
  const { theme, t } = useVinnoliAppearance();
  const hasFail = items.some((i) => i.status === 'mismatch');
  const tone = items.length === 0 ? theme.green : hasFail ? theme.rose : theme.amber;
  const soft = items.length === 0 ? theme.greenSoft : hasFail ? theme.roseSoft : theme.amberSoft;
  const shown = items.slice(0, MAX_SHOWN);
  const more = items.length - shown.length;

  return (
    <Card style={[styles.card, { borderLeftWidth: 4, borderLeftColor: tone }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: soft }]}>{items.length === 0 ? <CheckCircle2 size={17} color={tone} /> : <AlertTriangle size={17} color={tone} />}</View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {items.length === 0 ? t('பலவீனம் எதுவும் இல்லை', 'No weak points') : t(`கவனிக்க வேண்டியவை · ${items.length}`, `Needs attention · ${items.length}`)}
          </Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {items.length === 0 ? t('10 பொருத்தங்களும் சாதகம்', 'All 10 poruthams are favourable') : t('மிக முக்கியமானது முதலில்', 'Most serious first')}
          </Text>
        </View>
      </View>
      {shown.map((it) => {
        const col = it.status === 'mismatch' ? theme.rose : theme.amber;
        const bg = it.status === 'mismatch' ? theme.roseSoft : theme.amberSoft;
        return (
          <View key={it.id} style={[styles.row, { borderTopColor: theme.border }]}>
            <View style={[styles.dot, { backgroundColor: col }]} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                  {it.name}
                </Text>
                {it.mandatory ? (
                  <View style={[styles.tag, { backgroundColor: bg }]}>
                    <Text style={[styles.tagTxt, { color: col }]}>{t('கட்டாயம்', 'MANDATORY')}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.note, { color: theme.textMuted }]}>{it.note}</Text>
            </View>
          </View>
        );
      })}
      {more > 0 ? <Text style={[styles.more, { color: theme.textMuted }]}>{t(`மேலும் ${more} கீழே`, `+${more} more below`)}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 12, lineHeight: 17 },
  row: { flexDirection: 'row', gap: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 14, fontWeight: '800', flexShrink: 1 },
  tag: { borderRadius: 99, paddingHorizontal: 7, paddingVertical: 2 },
  tagTxt: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  note: { fontSize: 12.5, lineHeight: 18 },
  more: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
