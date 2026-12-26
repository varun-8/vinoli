import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Text } from '../AppText';
import { FIRST_CALENDAR_YEAR, LAST_CALENDAR_YEAR } from './monthData';
import { useVinnoliAppearance } from '../../context/AppContext';

interface Props {
  visible: boolean;
  year: number;
  month: number;
  todayYear: number;
  todayMonth: number;
  monthNames: string[];
  onPick: (year: number, month: number) => void;
  onToday: () => void;
  onClose: () => void;
}

/** Jump straight to any month: year stepper above a 12-month grid. */
export function MonthPicker({ visible, year, month, todayYear, todayMonth, monthNames, onPick, onToday, onClose }: Props) {
  const { theme, t } = useVinnoliAppearance();
  const [y, setY] = useState(year);
  useEffect(() => {
    if (visible) setY(year);
  }, [visible, year]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('மூடு', 'Close')}>
        <Pressable style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]} onPress={() => undefined}>
          <View style={styles.yearRow}>
            <Pressable onPress={() => setY(Math.max(FIRST_CALENDAR_YEAR, y - 1))} disabled={y <= FIRST_CALENDAR_YEAR} hitSlop={8} style={[styles.step, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button" accessibilityLabel={t('முந்தைய ஆண்டு', 'Previous year')}>
              <ChevronLeft size={20} color={theme.textPrimary} />
            </Pressable>
            <Text style={[styles.year, { color: theme.textPrimary }]}>{y}</Text>
            <Pressable onPress={() => setY(Math.min(LAST_CALENDAR_YEAR, y + 1))} disabled={y >= LAST_CALENDAR_YEAR} hitSlop={8} style={[styles.step, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button" accessibilityLabel={t('அடுத்த ஆண்டு', 'Next year')}>
              <ChevronRight size={20} color={theme.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.grid}>
            {monthNames.map((name, i) => {
              const on = y === year && i === month;
              const isNow = y === todayYear && i === todayMonth;
              return (
                <Pressable
                  key={name}
                  onPress={() => onPick(y, i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={[
                    styles.cell,
                    { backgroundColor: on ? theme.accentBlue : theme.bgSubtle, borderColor: isNow && !on ? theme.accentBlue : 'transparent' },
                  ]}
                >
                  <Text style={{ color: on ? '#FFF' : theme.textPrimary, fontSize: 14, fontWeight: on ? '800' : '600' }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={onToday} style={[styles.today, { backgroundColor: theme.accentBlueSoft }]} accessibilityRole="button">
            <Text style={{ color: theme.accentBlue, fontSize: 14, fontWeight: '800' }}>{t('இன்றைய மாதம்', 'This month')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 400, borderRadius: 28, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 16 },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  year: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '31.4%', minHeight: 52, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  today: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
