import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';
import { Text } from '../AppText';
import { DetailSheet } from '../DetailSheet';
import { SheetGrabber, StateView } from '../ui';
import { useVinnoliAppearance } from '../../context/AppContext';
import { CalIcon, VRATAM_ICON } from './CalIcon';
import { EVENT_FILTERS, type EventFilter } from './eventFilters';
import { VRATAM_META } from './meta';

function filterLabel(id: EventFilter) {
  switch (id) {
    case 'muhurtham': return ['திருமண முகூர்த்தம்', 'Wedding Muhurtham', 'muhurtham'] as const;
    case 'chandrashtamam': return ['சந்திராஷ்டமம்', 'Chandrashtamam', 'caution'] as const;
    case 'festival': return ['விழாக்கள்', 'Festivals', 'festival'] as const;
    case 'holiday': return ['அரசு விடுமுறை', 'Public holidays', 'holiday'] as const;
    default: return [VRATAM_META[id].nameTa, VRATAM_META[id].nameEn, VRATAM_ICON[id]] as const;
  }
}

export function CalendarFilterSheet({ value, onSave, onClose }: {
  value: EventFilter[];
  onSave: (next: EventFilter[]) => Promise<void>;
  onClose: () => void;
}) {
  const { theme, t } = useVinnoliAppearance();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const locked = useRef(false);

  async function apply(close: () => void) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true);
    setError(false);
    try {
      await onSave(draft);
      close();
    } catch {
      setError(true);
      setSaving(false);
      locked.current = false;
    }
  }

  return <DetailSheet onClose={onClose} style={[styles.sheet, { backgroundColor: theme.bgSurface, paddingBottom: insets.bottom + 12 }]}>
    {close => <>
      <SheetGrabber />
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.textPrimary }]}>{t('நாட்காட்டி வடிகட்டிகள்', 'Calendar filters')}</Text>
        <Pressable disabled={saving} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')} onPress={close} style={styles.close}><X size={21} color={theme.textPrimary} /></Pressable>
      </View>
      <View style={styles.bulk}>
        <Pressable disabled={saving} accessibilityRole="button" onPress={() => setDraft([...EVENT_FILTERS])} style={styles.bulkButton}><Text style={{ color: theme.accentBlue }}>{t('அனைத்தும் காட்டு', 'Show all')}</Text></Pressable>
        <Pressable disabled={saving} accessibilityRole="button" onPress={() => setDraft([])} style={styles.bulkButton}><Text style={{ color: theme.accentBlue }}>{t('அனைத்தையும் நீக்கு', 'Clear all')}</Text></Pressable>
      </View>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.list}>
        {EVENT_FILTERS.map(id => {
          const [ta, en, icon] = filterLabel(id);
          const checked = draft.includes(id);
          const color = checked ? theme.accentBlue : theme.textMuted;
          return <Pressable key={id} disabled={saving} accessibilityRole="checkbox" aria-checked={checked}
            onPress={() => setDraft(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])}
            style={[styles.option, { backgroundColor: checked ? theme.accentBlueSoft : theme.bgSubtle }]}>
            <CalIcon name={icon} color={color} size={18} />
            <Text style={[styles.optionLabel, { color: theme.textPrimary }]}>{t(ta, en)}</Text>
            <View style={[styles.checkbox, { borderColor: color, backgroundColor: checked ? theme.accentBlueSoft : theme.bgSurface }]}>
              {checked ? <Check size={14} color={color} strokeWidth={2.5} /> : null}
            </View>
          </Pressable>;
        })}
      </ScrollView>
      {error ? <StateView compact kind="error" title={t('வடிகட்டிகளைச் சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.', 'Could not save filters. Try again.')} /> : null}
      <Pressable disabled={saving} accessibilityRole="button" onPress={() => void apply(close)} style={[styles.apply, { backgroundColor: theme.accentBlueSoft }]}>
        <Text style={{ color: theme.accentBlue, fontWeight: '800' }}>{saving ? t('சேமிக்கிறது…', 'Saving…') : t('வடிகட்டிகளைப் பயன்படுத்து', 'Apply filters')}</Text>
      </Pressable>
    </>}
  </DetailSheet>;
}

const styles = StyleSheet.create({
  sheet: { maxHeight: '87%', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10, paddingHorizontal: 16, gap: 5 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { flex: 1, fontSize: 19, fontWeight: '800' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bulk: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  bulkButton: { minHeight: 44, justifyContent: 'center' },
  list: { gap: 6, paddingBottom: 5 },
  option: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 13, padding: 10 },
  optionLabel: { flex: 1, fontWeight: '700' },
  checkbox: { height: 21, width: 21, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  apply: { minHeight: 46, padding: 8, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
