import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoli } from '../context/AppContext';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export interface SheetAction {
  key: string;
  icon: IconType;
  label: string;
  desc?: string;
  tone?: 'default' | 'danger';
  onPress: () => void;
}

interface Props {
  visible: boolean;
  initial: string;
  title: string;
  subtitle?: string;
  /** Small pills under the title, e.g. rasi / lagna / star. */
  chips?: string[];
  actions: SheetAction[];
  cancelLabel?: string;
  onClose: () => void;
}

/** Themed bottom sheet: gradient identity header, then a list of rich actions. */
export function ActionSheet({ visible, initial, title, subtitle, chips, actions, cancelLabel = 'Cancel', onClose }: Props) {
  const { theme } = useVinnoli();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(380)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      y.setValue(380);
      fade.setValue(0);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, friction: 9, tension: 85, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, y, fade]);

  const dismiss = (after?: () => void) => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(y, { toValue: 380, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      onClose();
      after?.();
    });
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => dismiss()} statusBarTranslucent>
      <View style={styles.wrap}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,10,20,0.6)', opacity: fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => dismiss()} accessibilityLabel={cancelLabel} />
        </Animated.View>

        <Animated.View style={[styles.sheet, { backgroundColor: theme.bgCanvas, paddingBottom: Math.max(insets.bottom, 14) + 8, transform: [{ translateY: y }] }]}>
          <View style={[styles.grabber, { backgroundColor: theme.border }]} />

          {/* Identity header */}
          <LinearGradient colors={theme.gradientHero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <Text pointerEvents="none" style={styles.watermark}>
              {initial}
            </Text>
            <View style={styles.avatar}>
              <Text style={styles.initial}>{initial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.sub} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
              {chips?.length ? (
                <View style={styles.chips}>
                  {chips.map((c) => (
                    <View key={c} style={styles.chip}>
                      <Text style={styles.chipText} numberOfLines={1}>
                        {c}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </LinearGradient>

          {/* Actions */}
          <View style={[styles.list, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
            {actions.map((a, i) => {
              const danger = a.tone === 'danger';
              const color = danger ? theme.rose : theme.accentBlue;
              return (
                <Pressable
                  key={a.key}
                  onPress={() => dismiss(a.onPress)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.row,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
                    pressed && { backgroundColor: danger ? theme.roseSoft : theme.accentBlueSoft },
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: danger ? theme.roseSoft : theme.accentBlueSoft }]}>
                    <a.icon size={21} color={color} strokeWidth={2.2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowLabel, { color: danger ? theme.rose : theme.textPrimary }]}>{a.label}</Text>
                    {a.desc ? <Text style={[styles.rowDesc, { color: theme.textMuted }]}>{a.desc}</Text> : null}
                  </View>
                  <ChevronRight size={18} color={theme.textMuted} />
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={() => dismiss()} style={[styles.cancel, { backgroundColor: theme.bgSurface, borderColor: theme.border }]} accessibilityRole="button">
            <Text style={{ color: theme.textPrimary, fontSize: 15.5, fontWeight: '800' }}>{cancelLabel}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 14, paddingTop: 10, gap: 12 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, padding: 16, overflow: 'hidden' },
  watermark: { position: 'absolute', right: 6, top: -20, fontSize: 110, fontWeight: '800', color: 'rgba(255,255,255,0.1)' },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#FFF', fontSize: 26, fontWeight: '800' },
  title: { color: '#FFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  sub: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  list: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 16, fontWeight: '800' },
  rowDesc: { fontSize: 12, marginTop: 2 },
  cancel: { minHeight: 52, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
