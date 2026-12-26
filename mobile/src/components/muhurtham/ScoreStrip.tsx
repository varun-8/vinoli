import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoliAppearance } from '../../context/AppContext';
import type { MuhurthamDay, MuhurthamRating } from '../../vedic/muhurtham';

const BAR_W = 12;
const GAP = 5;
const H = 96;
const MONTHS_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** One bar per day; height = score, colour = rating. Bars grow in a wave; tap a bar to inspect that day. */
export function ScoreStrip({
  days,
  selected,
  onSelect,
  colorFor,
}: {
  days: MuhurthamDay[];
  selected: string | null;
  onSelect: (d: MuhurthamDay) => void;
  colorFor: (r: MuhurthamRating) => string;
}) {
  const { theme, lang } = useVinnoliAppearance();
  const grow = useRef(new Animated.Value(0)).current;
  const first = days[0]?.dateStr ?? '';

  useEffect(() => {
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [grow, first, days.length]);

  const n = Math.max(days.length, 1);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4 }}>
      <View>
        <View style={[styles.bars, { height: H }]}>
          {days.map((d, i) => {
            const h = Math.max(10, (d.score / 100) * H);
            const start = (i / n) * 0.55;
            const s = grow.interpolate({ inputRange: [start, start + 0.45], outputRange: [0, 1], extrapolate: 'clamp' });
            const ty = grow.interpolate({ inputRange: [start, start + 0.45], outputRange: [h / 2, 0], extrapolate: 'clamp' });
            const on = d.dateStr === selected;
            const col = colorFor(d.rating);
            return (
              <Pressable key={d.dateStr} onPress={() => onSelect(d)} hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }} style={styles.slot} accessibilityRole="button" accessibilityLabel={`${d.dateStr} ${d.score}`}>
                <Animated.View
                  style={{
                    width: BAR_W,
                    height: h,
                    borderRadius: 6,
                    backgroundColor: col,
                    opacity: on || !selected ? 1 : 0.45,
                    borderWidth: on ? 2 : 0,
                    borderColor: theme.textPrimary,
                    transform: [{ translateY: ty }, { scaleY: s }],
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        <View style={styles.labels}>
          {days.map((d, i) => {
            const dayNum = Number(d.dateStr.slice(8));
            const show = dayNum === 1 || i === 0 || i % 7 === 0;
            return (
              <View key={d.dateStr} style={styles.slot}>
                {show ? (
                  <Text style={[styles.label, { color: dayNum === 1 || i === 0 ? theme.accentBlue : theme.textMuted }]} numberOfLines={1}>
                    {dayNum === 1 || i === 0 ? `${dayNum} ${(lang === 'ta' ? MONTHS_TA : MONTHS_EN)[Number(d.dateStr.slice(5, 7)) - 1]}` : dayNum}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: GAP },
  labels: { flexDirection: 'row', gap: GAP, marginTop: 6, height: 16 },
  slot: { width: BAR_W, alignItems: 'center', justifyContent: 'flex-end' },
  label: { position: 'absolute', left: 0, width: 44, fontSize: 10, fontWeight: '800' },
});
