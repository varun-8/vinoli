import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, CalendarPlus, ChevronRight, Trash2 } from 'lucide-react-native';
import { Text } from '../src/components/AppText';
import { fmtDate } from '../src/components/chart/parts';
import { useRatingMeta } from '../src/components/calendar/ShubhaMuhurtham';
import { MuhurthamDetail } from '../src/components/MuhurthamDetail';
import { pageStyles } from '../src/components/pageStyles';
import { Card, NavHeader, StateView } from '../src/components/ui';
import { useVinnoliAppearance } from '../src/context/AppContext';
import { buildMuhurthamIcs } from '../src/services/muhurthamIcs';
import { useMuhurthamShortlist, type ShortlistedMuhurtham } from '../src/services/muhurthamShortlist';
import { MUHURTHAM_RULES } from '../src/vedic/muhurtham';

export default function MuhurthamShortlistScreen() {
  const { theme, lang, t } = useVinnoliAppearance();
  const insets = useSafeAreaInsets();
  const shortlist = useMuhurthamShortlist();
  const entries = [...shortlist.entries].sort((a, b) => a.day.dateStr.localeCompare(b.day.dateStr));
  const ratingFor = useRatingMeta();
  const [selected, setSelected] = useState<ShortlistedMuhurtham | null>(null);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<'export' | 'remove' | null>(null);

  async function exportDates(dates: ShortlistedMuhurtham[]) {
    setError(null);
    setExporting(true);
    try {
      const { exportMuhurthamCalendar } = await import('../src/services/exportMuhurtham');
      await exportMuhurthamCalendar(buildMuhurthamIcs(dates, lang));
    } catch {
      setError('export');
    } finally {
      setExporting(false);
    }
  }

  const errorMessage = error === 'export'
    ? t('காலண்டர் கோப்பைத் திறக்க முடியவில்லை', 'Could not share the calendar file')
    : t('நாளை நீக்க முடியவில்லை', 'Could not remove the date');

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.bgCanvas }}>
      <NavHeader title={t('முகூர்த்தப் பட்டியல்', 'Muhurtham shortlist')} />
      <FlatList data={entries} keyExtractor={entry => entry.id}
        contentContainerStyle={[pageStyles.column, styles.body, { paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={entries.length ? <Card style={styles.exportCard}>
          <View style={[styles.badge, { backgroundColor: theme.accentBlueSoft }]}><Bookmark size={21} color={theme.accentBlue} /></View>
          <View style={{ gap: 5 }}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.textPrimary }]}>{t(`சேமித்த நாட்கள் · ${entries.length}`, `Saved dates · ${entries.length}`)}</Text>
            <Text style={{ color: theme.textMuted }}>{t('நாட்களை முழு நாள் பதிவுகளாக காலண்டரில் சேர்க்கலாம்.', 'Import these candidates as all-day events in your calendar.')}</Text>
          </View>
          <Pressable accessibilityRole="button" disabled={exporting} onPress={() => void exportDates(entries)}
            style={[styles.action, { backgroundColor: theme.accentBlueSoft }]}>
            <CalendarPlus size={18} color={theme.accentBlue} />
            <Text style={{ color: theme.accentBlue, fontWeight: '800' }}>{t('அனைத்து நாட்களையும் ஏற்றுமதி செய்', 'Export all dates (.ics)')}</Text>
          </Pressable>
          {error && !selected ? <StateView compact kind="error" title={errorMessage} /> : null}
        </Card> : undefined}
        ListEmptyComponent={shortlist.status === 'loading'
          ? <StateView kind="loading" />
          : shortlist.status === 'error'
            ? <StateView kind="error" title={t('பட்டியலைத் திறக்க முடியவில்லை', 'Could not open the shortlist')} actionLabel={t('மீண்டும் முயல்', 'Retry')} onAction={shortlist.reload} />
            : <StateView kind="empty" title={t('சேமித்த நாட்கள் இல்லை', 'No saved dates')} message={t('நாள் விவரங்களைத் திறந்து முகூர்த்த நாளைச் சேமிக்கவும்.', 'Open a day in the finder and save it to your shortlist.')} />}
        renderItem={({ item }) => {
          const rule = MUHURTHAM_RULES[item.activity];
          const rating = ratingFor(item.day.rating);
          const date = fmtDate(item.day.dateStr, lang === 'ta');
          return (
            <Card style={styles.row}>
              <Pressable accessibilityRole="button" onPress={() => { setSelected(item); setError(null); }} style={styles.openDay}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.title, { color: theme.textPrimary }]}>{date}</Text>
                  <Text style={{ color: theme.textMuted }}>{[t(rule.nameTa, rule.nameEn), item.location.label, item.profileName].filter(Boolean).join(' · ')}</Text>
                  <Text style={{ color: rating.color, fontWeight: '800' }}>{t(rating.ta, rating.en)} · {item.day.score}/100</Text>
                </View>
                <ChevronRight size={17} color={theme.textMuted} />
              </Pressable>
              <Pressable accessibilityRole="button" disabled={shortlist.saving} accessibilityLabel={t(`${date} நீக்கு`, `Remove ${date}`)}
                style={[styles.badge, { backgroundColor: theme.roseSoft }]} onPress={async () => {
                  setError(null);
                  try { await shortlist.toggle(item); } catch { setError('remove'); }
                }}>
                <Trash2 size={18} color={theme.rose} />
              </Pressable>
            </Card>
          );
        }}
      />
      {selected && <MuhurthamDetail day={selected.day} savedLocation={selected.location} activity={selected.activity}
        tone={theme.gradientPrimary} rating={ratingFor(selected.day.rating)} onClose={() => { setSelected(null); setError(null); }}
        action={<>
          <Pressable accessibilityRole="button" disabled={exporting} onPress={() => void exportDates([selected])}
            style={[styles.action, { backgroundColor: theme.accentBlueSoft }]}>
            <CalendarPlus size={18} color={theme.accentBlue} />
            <Text style={{ color: theme.accentBlue, fontWeight: '800' }}>{t('இந்த நாளை ஏற்றுமதி செய்', 'Export this date (.ics)')}</Text>
          </Pressable>
          {error ? <StateView compact kind="error" title={errorMessage} /> : null}
        </>} />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, padding: 16 },
  exportCard: { padding: 16, gap: 10 },
  badge: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  action: { minHeight: 48, gap: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', padding: 10, borderRadius: 14 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 },
  openDay: { flex: 1, minHeight: 56, alignItems: 'center', flexDirection: 'row', gap: 8 },
  title: { fontSize: 17, fontWeight: '800' },
});
