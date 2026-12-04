import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { RELATION_LABELS, SavedProfile, useVinnoli } from '../../context/AppContext';
import { computeFullMarriageMatch, PoruthamItem, PoruthamResult } from '../../vedic/porutham';
import { Card } from '../ui';

interface Row {
  partner: SavedProfile;
  result: PoruthamResult;
  baseIsBride: boolean;
  blocked: boolean;
}

/** The base profile plays the bride when female (or when the other is male); otherwise the groom. */
const baseIsBrideFor = (base: SavedProfile, other: SavedProfile) => base.gender === 'female' || (base.gender !== 'male' && other.gender === 'male');

/** Ranks one saved profile against every other saved profile by the ten-porutham score. */
export function FamilyMatch() {
  const { theme, t, lang, savedProfiles, activeInput, ayanamsa } = useVinnoli();
  const [baseId, setBaseId] = useState(activeInput.id);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [rowsKey, setRowsKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const base = savedProfiles.find((p) => p.id === baseId) ?? activeInput;
  const key = `${base.id}|${ayanamsa}|${savedProfiles.map((p) => p.id).join(',')}`;
  const partners = savedProfiles.filter((p) => p.id !== base.id);
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  const run = () => {
    setBusy(true);
    setOpenId(null);
    // Let the spinner paint before the (synchronous) chart maths.
    setTimeout(() => {
      const out: Row[] = partners.map((p) => {
        const baseIsBride = baseIsBrideFor(base, p);
        const b = baseIsBride ? base : p;
        const g = baseIsBride ? p : base;
        const result = computeFullMarriageMatch({ ...b, gender: 'female', ayanamsa }, { ...g, gender: 'male', ayanamsa });
        return { partner: p, result, baseIsBride, blocked: result.items.some((i) => i.critical && i.status === 'mismatch') };
      });
      out.sort((a, b) => Number(a.blocked) - Number(b.blocked) || b.result.totalScore - a.result.totalScore);
      setRows(out);
      setRowsKey(key);
      setBusy(false);
    }, 60);
  };

  const shown = rows && rowsKey === key ? rows : null;
  const tone = (v: PoruthamResult['verdictEn']) => (v === 'Highly Recommended' || v === 'Recommended' ? theme.green : v === 'Moderate' ? theme.amber : theme.rose);
  const dot = (i: PoruthamItem) => (i.status === 'match' ? theme.green : i.status === 'partial' ? theme.amber : theme.rose);

  return (
    <View style={{ gap: 12 }}>
      <Text style={[styles.cap, { color: theme.textMuted }]}>{t('💞 குடும்பப் பொருத்த வரிசை', '💞 FAMILY COMPATIBILITY')}</Text>
      <Card style={styles.card}>
        {partners.length === 0 ? (
          <Text style={[styles.sub, { color: theme.textMuted }]}>{t('ஒப்பிட மேலும் ஜாதகங்களைச் சேர்க்கவும்.', 'Add more saved charts to compare them here.')}</Text>
        ) : (
          <>
            <Text style={[styles.sub, { color: theme.textMuted }]}>{t('ஒரு ஜாதகத்தை மற்ற அனைத்துடனும் 10 பொருத்தத்தில் ஒப்பிட்டு வரிசைப்படுத்தும்.', 'Compare one chart against all the others on the 10 poruthams and rank them.')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {savedProfiles.map((p) => {
                const on = p.id === base.id;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setBaseId(p.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={[styles.chip, { backgroundColor: on ? theme.accentBlue : theme.bgSubtle, borderColor: on ? theme.accentBlue : theme.border }]}
                  >
                    <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 13, fontWeight: '700' }}>{p.name.split(' ')[0]}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={run} disabled={busy} accessibilityRole="button" style={[styles.run, { backgroundColor: theme.textPrimary }]}>
              {busy ? <ActivityIndicator color={theme.bgCanvas} /> : <Text style={{ color: theme.bgCanvas, fontSize: 15, fontWeight: '800' }}>{shown ? t('மீண்டும் கணி', 'Recompute') : t(`${base.name.split(' ')[0]}-ஐ ${partners.length} பேருடன் ஒப்பிடு`, `Compare ${base.name.split(' ')[0]} with ${partners.length}`)}</Text>}
            </Pressable>
          </>
        )}

        {shown?.map((r, i) => {
          const open = openId === r.partner.id;
          const c = tone(r.result.verdictEn);
          const rel = RELATION_LABELS[r.partner.relation] || RELATION_LABELS.other;
          return (
            <Pressable key={r.partner.id} onPress={() => setOpenId(open ? null : r.partner.id)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={[styles.row, { borderTopColor: theme.border }]}>
              <View style={styles.rowTop}>
                <Text style={[styles.rank, { color: i === 0 ? theme.gold : theme.textMuted }]}>{i + 1}</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={styles.rowTitle}>
                    <Text style={[styles.name, { color: theme.textPrimary }]} numberOfLines={1}>
                      {r.partner.name}
                    </Text>
                    <Text style={[styles.score, { color: c }]}>
                      {r.result.totalScore}
                      <Text style={{ color: theme.textMuted, fontSize: 12 }}>/10</Text>
                    </Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: theme.bgSubtle }]}>
                    <View style={{ width: `${Math.max(4, r.result.totalScore * 10)}%`, height: '100%', borderRadius: 4, backgroundColor: c }} />
                  </View>
                  <Text style={[styles.meta, { color: theme.textMuted }]} numberOfLines={1}>
                    {L(rel.ta, rel.en)} · {L(r.result.verdictTa, r.result.verdictEn)}
                    {r.blocked ? `  ·  ⚠️ ${t('கட்டாயப் பொருத்தம் இல்லை', 'mandatory porutham fails')}` : ''}
                    {r.result.sevvaiSummary && !r.result.sevvaiSummary.compatible ? `  ·  🔴 ${t('செவ்வாய்', 'Sevvai')}` : ''}
                  </Text>
                </View>
              </View>
              {open ? (
                <View style={styles.items}>
                  {r.result.items.map((it) => (
                    <View key={it.id} style={styles.item}>
                      <View style={[styles.itemDot, { backgroundColor: dot(it) }]} />
                      <Text style={[styles.itemName, { color: theme.textPrimary }]} numberOfLines={1}>
                        {L(it.nameTa, it.nameEn)}
                      </Text>
                    </View>
                  ))}
                  <Text style={[styles.meta, { color: theme.textMuted, width: '100%' }]}>
                    {r.baseIsBride ? t(`${base.name} மணமகளாகக் கணிக்கப்பட்டது`, `${base.name} taken as bride`) : t(`${base.name} மணமகனாகக் கணிக்கப்பட்டது`, `${base.name} taken as groom`)}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  cap: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, paddingHorizontal: 4 },
  card: { padding: 16, gap: 14 },
  sub: { fontSize: 13, lineHeight: 19 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 16, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  run: { minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, gap: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: { width: 22, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  rowTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: '800' },
  score: { fontSize: 20, fontWeight: '800' },
  track: { height: 6, borderRadius: 4, overflow: 'hidden' },
  meta: { fontSize: 12, fontWeight: '500', lineHeight: 17 },
  items: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingLeft: 34 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '47%' },
  itemDot: { width: 8, height: 8, borderRadius: 4 },
  itemName: { flex: 1, fontSize: 12.5, fontWeight: '600' },
});
