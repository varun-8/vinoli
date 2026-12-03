import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Info } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoli } from '../context/AppContext';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

export interface ConfirmSheetProps {
  visible: boolean;
  tone?: 'danger' | 'primary';
  icon: IconType;
  title: string;
  message: string;
  /** Optional preview of the thing being acted on (avatar initial + two lines). */
  subject?: { initial: string; line1: string; line2?: string; chips?: string[] };
  /** Short bullet notes shown under the message. */
  notes?: string[];
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Themed bottom-sheet confirmation used for destructive / discard actions. */
export function ConfirmSheet({
  visible,
  tone = 'danger',
  icon: Icon,
  title,
  message,
  subject,
  notes,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  const { theme } = useVinnoli();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(420)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      y.setValue(420);
      fade.setValue(0);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, friction: 9, tension: 80, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, y, fade]);

  const dismiss = (after: () => void) => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.timing(y, { toValue: 420, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(() => after());
  };

  const danger = tone === 'danger';
  const accent = danger ? theme.rose : theme.accentBlue;
  const soft = danger ? theme.roseSoft : theme.accentBlueSoft;
  const grad: [string, string] = danger ? ['#E8506A', '#C2304F'] : theme.gradientPrimary;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={() => dismiss(onCancel)} statusBarTranslucent>
      <View style={styles.wrap}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,10,20,0.6)', opacity: fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => dismiss(onCancel)} accessibilityLabel={cancelLabel} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: theme.bgSurface, borderColor: theme.border, paddingBottom: Math.max(insets.bottom, 16) + 8, transform: [{ translateY: y }] },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.border }]} />

          <View style={[styles.halo, { backgroundColor: soft }]}>
            <View style={[styles.haloInner, { backgroundColor: accent + '26' }]}>
              <Icon size={28} color={accent} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.textMuted }]}>{message}</Text>

          {subject ? (
            <View style={[styles.subject, { backgroundColor: theme.bgSubtle, borderColor: theme.border }]}>
              <LinearGradient colors={theme.gradientPrimary} style={styles.subjectAvatar}>
                <Text style={styles.subjectInitial}>{subject.initial}</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.subjectName, { color: theme.textPrimary }]} numberOfLines={1}>
                  {subject.line1}
                </Text>
                {subject.line2 ? (
                  <Text style={[styles.subjectSub, { color: theme.textMuted }]} numberOfLines={1}>
                    {subject.line2}
                  </Text>
                ) : null}
                {subject.chips?.length ? (
                  <View style={styles.subjectChips}>
                    {subject.chips.map((c) => (
                      <View key={c} style={[styles.subjectChip, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}>
                        <Text style={{ color: theme.textMuted, fontSize: 10.5, fontWeight: '700' }} numberOfLines={1}>
                          {c}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {notes?.length ? (
            <View style={styles.notes}>
              {notes.map((n) => (
                <View key={n} style={styles.noteRow}>
                  <Info size={14} color={accent} style={{ marginTop: 3 }} />
                  <Text style={[styles.noteText, { color: theme.textMuted }]}>{n}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.btnCol}>
            <Pressable onPress={() => dismiss(onConfirm)} accessibilityRole="button" style={[styles.confirmWrap, { shadowColor: accent }]}>
              <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
                <Icon size={18} color="#FFF" strokeWidth={2.4} />
                <Text style={[styles.btnText, { color: '#FFF' }]}>{confirmLabel}</Text>
              </LinearGradient>
            </Pressable>
            <Pressable onPress={() => dismiss(onCancel)} style={[styles.btn, styles.cancel, { backgroundColor: theme.bgSubtle }]} accessibilityRole="button">
              <Text style={[styles.btnText, { color: theme.textPrimary }]}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 10, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0 },
  grabber: { width: 44, height: 5, borderRadius: 3, marginBottom: 18 },
  halo: { width: 108, height: 108, borderRadius: 54, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  haloInner: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 21, fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  message: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  subject: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 14, marginTop: 18 },
  subjectChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  subjectChip: { borderRadius: 99, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 9, paddingVertical: 3 },
  subjectAvatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  subjectInitial: { color: '#FFF', fontSize: 19, fontWeight: '800' },
  subjectName: { fontSize: 15.5, fontWeight: '800' },
  subjectSub: { fontSize: 12, marginTop: 2 },
  notes: { alignSelf: 'stretch', gap: 6, marginTop: 14 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteText: { flex: 1, fontSize: 12.5, lineHeight: 19 },
  btnCol: { alignSelf: 'stretch', gap: 10, marginTop: 20 },
  confirmWrap: { borderRadius: 18, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  btn: { minHeight: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  cancel: { borderWidth: 0 },
  btnText: { fontSize: 15, fontWeight: '800' },
});
