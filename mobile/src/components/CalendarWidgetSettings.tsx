import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { CalendarDays, Check, Heart, RefreshCw, Sunrise } from 'lucide-react-native';
import { Text } from './AppText';
import { StateView } from './ui';
import { useVinnoli } from '../context/AppContext';
import { calendarWidgetAvailable, refreshCalendarWidget } from '../widgets/CalendarWidgetSync';
import { calendarWidgetTimeline, type CalendarWidgetData, type CalendarWidgetMode } from '../widgets/calendarData';
import { saveWidgetMode, useCalendarWidgetMode } from '../widgets/widgetPreferences';

const MODES = [
  { id: 'date', icon: CalendarDays, ta: 'தமிழ் தேதி', en: 'Tamil date', detailTa: 'தேதி, தமிழ் ஆண்டு, ஊர்', detailEn: 'Date, Tamil year and city' },
  { id: 'panchangam', icon: Sunrise, ta: 'பஞ்சாங்கம்', en: 'Panchangam', detailTa: 'திதி, நட்சத்திரம், ராகு காலம்', detailEn: 'Tithi, nakshatra and Rahu Kalam' },
  { id: 'muhurtham', icon: Heart, ta: 'அடுத்த முகூர்த்த நாள்', en: 'Next Muhurtham day', detailTa: 'பொதுவாகச் சாதகமான திருமண நாள்', detailEn: 'Generally favourable wedding date' },
] as const;

export function CalendarWidgetSettings() {
  const { theme, t, location } = useVinnoli();
  const mode = useCalendarWidgetMode();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'idle' | 'refreshed' | 'save-error' | 'refresh-error'>('idle');
  const [preview, setPreview] = useState<{ mode: CalendarWidgetMode; props: CalendarWidgetData | null } | null>(null);

  useEffect(() => {
    if (!mode) return;
    const timer = setTimeout(() => {
      try {
        setPreview({ mode, props: calendarWidgetTimeline(new Date(), location, 1, mode)[0].props });
      } catch {
        setPreview({ mode, props: null });
      }
    }, 20);
    return () => clearTimeout(timer);
  }, [location, mode]);

  async function save(next: CalendarWidgetMode) {
    setBusy(true);
    setStatus('idle');
    try {
      await saveWidgetMode(next);
    } catch {
      setStatus('save-error');
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!mode) return;
    setBusy(true);
    setStatus('idle');
    try {
      await refreshCalendarWidget(location, mode);
      setStatus('refreshed');
    } catch {
      setStatus('refresh-error');
    } finally {
      setBusy(false);
    }
  }

  const current = preview?.mode === mode ? preview : null;
  const props = current?.props;
  return (
    <View style={styles.wrap}>
      {MODES.map(({ id, icon: Icon, ta, en, detailTa, detailEn }) => (
        <Pressable key={id} accessibilityRole="radio" aria-checked={mode === id}
          disabled={busy || !mode} onPress={() => { if (mode !== id) void save(id); }}
          style={[styles.option, { backgroundColor: mode === id ? theme.accentBlueSoft : theme.bgSubtle, borderColor: mode === id ? theme.accentBlue : theme.border }]}>
          <Icon size={18} color={theme.accentBlue} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.optionTitle, { color: theme.textPrimary }]}>{t(ta, en)}</Text>
            <Text style={[styles.secondary, { color: theme.textMuted }]}>{t(detailTa, detailEn)}</Text>
          </View>
          {mode === id && <Check size={18} color={theme.accentBlue} />}
        </Pressable>
      ))}
      <Text accessibilityRole="header" style={[styles.secondary, { color: theme.textMuted }]}>{t('முன்னோட்டம்', 'Widget preview')}</Text>
      <View style={[styles.preview, { backgroundColor: theme.bgCanvas, borderColor: theme.border }]}>
        {!current ? <StateView compact kind="loading" title={t('முன்னோட்டம் தயாராகிறது…', 'Loading preview…')} />
          : !props ? <StateView compact kind="error" title={t('முன்னோட்டம் கிடைக்கவில்லை', 'Preview unavailable')} /> : <>
            <Text style={[styles.optionTitle, { color: theme.gold }]}>{props.heading}</Text>
            <Text style={[styles.date, { color: theme.textPrimary }]}>{props.tamilDate}</Text>
            {props.panchangam ? <Text style={{ color: theme.textPrimary }}>{props.panchangam}</Text> : null}
            {props.rahu ? <Text style={{ color: theme.textPrimary }}>{props.rahu}</Text> : null}
            <Text style={[styles.secondary, { color: theme.textMuted }]}>{[props.city, props.date].filter(Boolean).join(' · ')}</Text>
          </>}
      </View>
      <Text style={[styles.secondary, { color: theme.textMuted }]}>{calendarWidgetAvailable ? t(
        'முகப்புத் திரையின் விட்ஜெட் பட்டியலில் தமிழ் நாட்காட்டியைச் சேர்க்கவும்.', 'Add Tamil Calendar from your device’s home-screen widget picker.',
      ) : t('முகப்புத் திரை விட்ஜெட்டுக்கு விண்ணொளியின் தனிச் செயலி தேவை.', 'Home-screen widgets require an installed Vinnoli build.')}</Text>
      {calendarWidgetAvailable && <>
        {Platform.OS === 'android' && <Text style={[styles.secondary, { color: theme.textMuted }]}>{t(
          'விட்ஜெட்டைப் புதுப்பிக்க விண்ணொளியைத் திறக்கவும்.', 'Open Vinnoli to refresh the Android widget.',
        )}</Text>}
        <Pressable accessibilityRole="button" disabled={busy || !mode} onPress={() => void refresh()}
          style={[styles.option, { backgroundColor: theme.accentBlueSoft, borderColor: theme.border }]}>
          <RefreshCw size={17} color={theme.accentBlue} />
          <Text style={[styles.optionTitle, { color: theme.accentBlue }]}>{t('விட்ஜெட்டைப் புதுப்பி', 'Refresh widget')}</Text>
        </Pressable>
      </>}
      {status === 'refreshed' && <Text accessibilityLiveRegion="polite" style={{ color: theme.green }}>{t('விட்ஜெட் தரவு புதுப்பிக்கப்பட்டது.', 'Widget data updated.')}</Text>}
      {status === 'save-error' && <StateView compact kind="error" title={t('விருப்பத்தைச் சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.', 'Could not save the widget option. Try again.')} />}
      {status === 'refresh-error' && <StateView compact kind="error" title={t('புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும்.', 'Widget refresh failed. Try again.')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 9 },
  option: { minHeight: 48, padding: 10, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
  optionTitle: { fontSize: 13, fontWeight: '800' },
  secondary: { fontSize: 12, lineHeight: 18 },
  preview: { minHeight: 112, padding: 13, gap: 4, borderWidth: 1, borderRadius: 17 },
  date: { fontSize: 21, fontWeight: '800' },
});
