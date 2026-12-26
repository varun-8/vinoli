import { Bell, BellOff } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useVinnoliAppearance } from '../context/AppContext';
import { Text } from './AppText';

export function ReminderButton({ id, at, title, label }: { id: string; at: number; title: string; label: string }) {
  const { theme, t } = useVinnoliAppearance();
  const [scheduled, setScheduled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const future = Number.isFinite(at) && at > openedAt;

  useEffect(() => {
    if (!future || Platform.OS === 'web') return;
    let active = true;
    void import('expo-notifications').then(n => n.getAllScheduledNotificationsAsync()).then(all => {
      if (active) setScheduled(all.some(request => request.identifier === id));
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [future, id]);

  if (!future || Platform.OS === 'web') return null;
  const Icon = scheduled ? BellOff : Bell;
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="button" disabled={busy || scheduled === null}
        style={{ minHeight: 48, paddingHorizontal: 14, flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: 14, backgroundColor: theme.accentBlueSoft }}
        onPress={async () => {
          setBusy(true);
          setError(false);
          try {
            const n = await import('expo-notifications');
            if (scheduled) {
              await n.cancelScheduledNotificationAsync(id);
            } else {
              if (Platform.OS === 'android') {
                await n.setNotificationChannelAsync('personal-reminders', { name: 'Vinnoli reminders', importance: n.AndroidImportance.DEFAULT });
              }
              const permission = await n.getPermissionsAsync();
              if (!permission.granted && !(await n.requestPermissionsAsync()).granted) {
                setError(true);
                return;
              }
              await n.scheduleNotificationAsync({
                identifier: id,
                content: { title: 'விண்ணொளி', body: title },
                trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: at, ...(Platform.OS === 'android' ? { channelId: 'personal-reminders' } : {}) },
              });
            }
            setScheduled(!scheduled);
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}>
        <Icon size={17} color={theme.accentBlue} />
        <Text style={{ flex: 1, fontWeight: '700', color: theme.accentBlue }}>
          {scheduled ? t('நினைவூட்டலை நீக்கு', 'Remove reminder') : label}
        </Text>
      </Pressable>
      {error && <Text accessibilityLiveRegion="polite" style={{ color: theme.rose }}>
        {t('நினைவூட்டலை அமைக்க முடியவில்லை. அறிவிப்பு அனுமதியைச் சரிபார்க்கவும்.', 'Could not update the reminder. Check notification permissions.')}
      </Text>}
    </View>
  );
}
