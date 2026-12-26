import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Calendar, Clock } from 'lucide-react-native';
import { useVinnoliAppearance } from '../context/AppContext';

interface DatePickerProps {
  label: string;
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  large?: boolean;
}

export function DatePickerField({ label, value, onChange, large }: DatePickerProps) {
  const { theme, lang } = useVinnoliAppearance();
  const [show, setShow] = useState(false);

  const parsedDate = (() => {
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return new Date(1995, 4, 15);
    return new Date(y, m - 1, d);
  })();

  const handleChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) {
      const yyyy = selected.getFullYear();
      const mm = String(selected.getMonth() + 1).padStart(2, '0');
      const dd = String(selected.getDate()).padStart(2, '0');
      onChange(`${yyyy}-${mm}-${dd}`);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, large && styles.labelL, { color: theme.textMuted }]}>{label}</Text>
      {Platform.OS === 'web' ? (
        <View style={[styles.btn, large && styles.btnL, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
          <Calendar size={large ? 19 : 15} color={theme.accentBlue} />
          {React.createElement('input', {
            type: 'date',
            value,
            onChange: (e: { target: { value: string } }) => onChange(e.target.value),
            style: {
              background: 'transparent',
              border: 'none',
              color: theme.textPrimary,
              fontSize: 13,
              fontWeight: 600,
              outline: 'none',
              flex: 1,
            },
          })}
        </View>
      ) : (
        <>
          <Pressable
            onPress={() => setShow((prev) => !prev)}
            style={[styles.btn, large && styles.btnL, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}
          >
            <Calendar size={large ? 19 : 15} color={theme.accentBlue} />
            <Text style={[styles.valText, large && styles.valTextL, { color: theme.textPrimary }]}>
              {lang === 'ta'
                ? `${String(parsedDate.getDate()).padStart(2, '0')} ${['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'][parsedDate.getMonth()]} ${parsedDate.getFullYear()}`
                : parsedDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </Text>
          </Pressable>
          {show && (
            <DateTimePicker
              value={parsedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
              maximumDate={new Date()}
              onChange={handleChange}
            />
          )}
        </>
      )}
    </View>
  );
}

interface TimePickerProps {
  label: string;
  value: string; // HH:MM (24h)
  onChange: (timeStr: string) => void;
  large?: boolean;
}

export function TimePickerField({ label, value, onChange, large }: TimePickerProps) {
  const { theme } = useVinnoliAppearance();
  const [show, setShow] = useState(false);

  const parsedTime = (() => {
    const [hh, mm] = value.split(':').map(Number);
    const d = new Date();
    d.setHours(Number.isFinite(hh) ? hh : 8, Number.isFinite(mm) ? mm : 30, 0, 0);
    return d;
  })();

  const formatted12h = parsedTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const handleChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) {
      const hh = String(selected.getHours()).padStart(2, '0');
      const mm = String(selected.getMinutes()).padStart(2, '0');
      onChange(`${hh}:${mm}`);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, large && styles.labelL, { color: theme.textMuted }]}>{label}</Text>
      {Platform.OS === 'web' ? (
        <View style={[styles.btn, large && styles.btnL, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
          <Clock size={large ? 19 : 15} color={theme.accentBlue} />
          {React.createElement('input', {
            type: 'time',
            value,
            onChange: (e: { target: { value: string } }) => onChange(e.target.value),
            style: {
              background: 'transparent',
              border: 'none',
              color: theme.textPrimary,
              fontSize: 13,
              fontWeight: 600,
              outline: 'none',
              flex: 1,
            },
          })}
        </View>
      ) : (
        <>
          <Pressable
            onPress={() => setShow((prev) => !prev)}
            style={[styles.btn, large && styles.btnL, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}
          >
            <Clock size={large ? 19 : 15} color={theme.accentBlue} />
            <Text style={[styles.valText, large && styles.valTextL, { color: theme.textPrimary }]}>{formatted12h}</Text>
          </Pressable>
          {show && (
            <DateTimePicker
              value={parsedTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
              is24Hour={false}
              onChange={handleChange}
            />
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 5 },
  label: { fontSize: 11, fontWeight: '700' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  valText: { fontSize: 13, fontWeight: '600' },
  labelL: { fontSize: 13 },
  btnL: { minHeight: 56, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 14, gap: 10 },
  valTextL: { fontSize: 16, fontWeight: '700' },
});
