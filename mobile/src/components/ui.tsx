import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, LayoutChangeEvent, Pressable, PressableProps, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { AlertCircle, ChevronLeft, Inbox } from 'lucide-react-native';
import { Text } from './AppText';
import { pageStyles } from './pageStyles';
import { useVinnoliAppearance } from '../context/AppContext';

/** The drag handle at the top of every bottom sheet: one size and colour everywhere (pass `onDark` over a gradient header). */
export function SheetGrabber({ onDark, style }: { onDark?: boolean; style?: StyleProp<ViewStyle> }) {
  const { theme } = useVinnoliAppearance();
  return <View style={[{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: onDark ? 'rgba(255,255,255,0.45)' : theme.border }, style]} />;
}

/** Placeholder block that pulses softly while real content is being prepared. */
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const { theme, reduceMotion } = useVinnoliAppearance();
  const pulse = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false }),
        Animated.timing(pulse, { toValue: 0.45, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true, isInteraction: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);
  return <Animated.View style={[{ backgroundColor: theme.bgSubtle, borderRadius: 14, opacity: reduceMotion ? 1 : pulse }, style]} />;
}

/** Soft elevation that adapts to light / dark mode. */
export function useCardShadow(): ViewStyle {
  const { dark } = useVinnoliAppearance();
  return dark
    ? {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 2,
      }
    : {
        shadowColor: '#1B1F3B',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.045,
        shadowRadius: 8,
        elevation: 1,
      };
}

/** Fades + slides children in on mount. Use `delay` to stagger, or change `key` to replay. */
export function Reveal({
  children,
  delay = 0,
  distance = 14,
  duration = 380,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { reduceMotion } = useVinnoliAppearance();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: Math.min(duration, 260),
      delay: Math.min(delay, 100),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, delay, duration, reduceMotion]);

  return (
    <Animated.View
      style={[
        style,
        reduceMotion ? null : {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }),
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Pressable that gently springs down on touch. */
export function PressScale({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children: React.ReactNode }) {
  const { reduceMotion } = useVinnoliAppearance();
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (to: number) => {
    if (!reduceMotion) Animated.spring(scale, { toValue: to, friction: 7, tension: 200, useNativeDriver: true, isInteraction: false }).start();
  };

  return (
    <Pressable {...rest} onPressIn={(e) => { spring(scaleTo); onPressIn?.(e); }} onPressOut={(e) => { spring(1); onPressOut?.(e); }}>
      <Animated.View style={[style, reduceMotion ? null : { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
}

/** iOS-style segmented control with a sliding thumb. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  const { theme, dark, reduceMotion } = useVinnoliAppearance();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === value)
  );
  const segW = width > 0 ? (width - 6) / options.length : 0;

  useEffect(() => {
    if (reduceMotion) {
      x.setValue(index * segW);
      return;
    }
    const animation = Animated.spring(x, { toValue: index * segW, friction: 9, tension: 120, useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [index, segW, x, reduceMotion]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={[segStyles.wrap, { backgroundColor: theme.bgSubtle }]}>
      {segW > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            segStyles.thumb,
            {
              width: segW,
              backgroundColor: dark ? theme.border : theme.bgSurface,
              transform: [{ translateX: x }],
            },
          ]}
        />
      )}
      {options.map((o) => {
        const active = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} style={segStyles.btn} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[segStyles.text, { color: active ? theme.accentBlue : theme.textMuted }]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const segStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', borderRadius: 13, padding: 3 },
  thumb: {
    position: 'absolute',
    top: 3,
    left: 3,
    bottom: 3,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  btn: { flex: 1, minHeight: 44, paddingVertical: 7, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 12, fontWeight: '700' },
});

/** Large screen title with optional subtitle and a trailing slot. */
export function ScreenTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const { theme } = useVinnoliAppearance();
  return (
    <Reveal distance={8}>
      <View style={[titleStyles.row, { borderBottomColor: theme.border }]}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={[titleStyles.title, { color: theme.textPrimary }]}>{title}</Text>
          {subtitle ? <Text style={[titleStyles.sub, { color: theme.textMuted }]}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </Reveal>
  );
}

const titleStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 29, lineHeight: 38, fontWeight: '800' },
  sub: { fontSize: 14, lineHeight: 21, marginTop: 3 },
});

/** Small uppercase section label. */
export function SectionLabel({ children }: { children: string }) {
  const { theme } = useVinnoliAppearance();
  return (
    <Text
      style={{
        color: theme.textMuted,
        fontSize: 12,
        lineHeight: 17,
        fontWeight: '800',
        paddingHorizontal: 4,
        marginTop: 4,
      }}
    >
      {children}
    </Text>
  );
}

/** Rounded surface card with soft shadow. */
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useVinnoliAppearance();
  const shadow = useCardShadow();
  return (
    <View
      style={[
        {
          backgroundColor: theme.bgSurface,
          borderColor: theme.border,
          borderWidth: 1,
          borderRadius: 20,
          overflow: 'visible',
        },
        shadow,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Pill shaped status badge. */
export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export type StateKind = 'empty' | 'error' | 'loading';

/**
 * One consistent look for empty / error / loading messages across screens.
 * `compact` renders a single-line inline notice (e.g. under a form field).
 */
export function StateView({
  kind,
  title,
  message,
  actionLabel,
  onAction,
  compact,
}: {
  kind: StateKind;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  const { theme } = useVinnoliAppearance();
  const tone = kind === 'error' ? theme.rose : kind === 'loading' ? theme.accentBlue : theme.textMuted;
  const bg = kind === 'error' ? theme.roseSoft : theme.accentBlueSoft;

  if (compact) {
    return (
      <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
        {kind === 'loading' ? <ActivityIndicator size="small" color={tone} /> : null}
        <Text style={{ color: tone, fontSize: 12.5, fontWeight: '600', textAlign: 'center', flexShrink: 1 }}>{message ?? title}</Text>
      </View>
    );
  }

  return (
    <Card style={{ padding: 20, alignItems: 'center', gap: 8 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        {kind === 'loading' ? (
          <ActivityIndicator size="small" color={tone} />
        ) : (
          kind === 'error' ? <AlertCircle size={20} strokeWidth={1.8} color={tone} /> : <Inbox size={20} strokeWidth={1.8} color={tone} />
        )}
      </View>
      {title ? <Text style={{ color: theme.textPrimary, fontSize: 15, fontWeight: '800', textAlign: 'center' }}>{title}</Text> : null}
      {message ? <Text style={{ color: theme.textMuted, fontSize: 13, textAlign: 'center', lineHeight: 19 }}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 99, backgroundColor: bg, marginTop: 4 }}
        >
          <Text style={{ color: tone === theme.textMuted ? theme.accentBlue : tone, fontWeight: '800', fontSize: 13 }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** Scrollable underline tabs for page sections: active tab is bold and accent-coloured with a thin indicator. */
export function TabStrip<T extends string>({
  tabs,
  value,
  onChange,
  small = false,
}: {
  tabs: { id: T; label: string; icon?: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }> }[];
  value: T;
  onChange: (id: T) => void;
  small?: boolean;
}) {
  const { theme, reduceMotion } = useVinnoliAppearance();
  return (
    <View style={[tabStyles.wrap, { borderBottomColor: theme.border }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tabStyles.row}>
        {tabs.map((tb) => {
          const on = tb.id === value;
          const Icon = tb.icon;
          return (
            <Pressable
              key={tb.id}
              onPress={() => onChange(tb.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[tabStyles.tab, small && tabStyles.tabSmall]}
            >
              <View style={tabStyles.inner}>
                {Icon ? <Icon size={small ? 14 : 16} color={on ? theme.accentBlue : theme.textMuted} strokeWidth={on ? 2.4 : 2} /> : null}
                <Text style={{ color: on ? theme.accentBlue : theme.textMuted, fontSize: small ? 13 : 14, fontWeight: on ? '800' : '600' }}>{tb.label}</Text>
              </View>
              <TabBar on={on} color={theme.accentBlue} reduceMotion={reduceMotion} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Underline that grows out from the centre when its tab becomes active. */
function TabBar({ on, color, reduceMotion }: { on: boolean; color: string; reduceMotion: boolean }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const animation = Animated.timing(v, { toValue: on ? 1 : 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [on, v, reduceMotion]);
  if (reduceMotion) return <View style={[tabStyles.bar, { backgroundColor: on ? color : 'transparent' }]} />;
  return <Animated.View style={[tabStyles.bar, { backgroundColor: color, opacity: v, transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }]} />;
}

const tabStyles = StyleSheet.create({
  wrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: { paddingHorizontal: 4, gap: 6 },
  tab: { minHeight: 48, paddingHorizontal: 12, justifyContent: 'flex-end' },
  tabSmall: { minHeight: 44 },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingBottom: 10 },
  bar: { height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});

/** Top bar for secondary screens: "‹ Back" on the left, centred title, balanced right side. One size everywhere (44 px touch area). */
export function NavHeader({
  title,
  backLabel,
  accent,
  titleColor,
  borderColor,
  right,
}: {
  title: string;
  backLabel?: string;
  accent?: string;
  titleColor?: string;
  borderColor?: string;
  right?: React.ReactNode;
}) {
  const { theme, t } = useVinnoliAppearance();
  const router = useRouter();
  const a = accent ?? theme.accentBlue;
  return (
    <View style={[pageStyles.column, navStyles.bar, { borderBottomColor: borderColor ?? theme.border }]}>
      <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel={backLabel ?? t('பின்', 'Back')} style={navStyles.side}>
        <View style={[navStyles.backIcon, { borderColor: borderColor ?? theme.border }]}>
          <ChevronLeft size={19} color={a} strokeWidth={1.9} />
        </View>
        <Text style={[navStyles.backText, { color: a }]} numberOfLines={1}>
          {backLabel ?? t('பின்', 'Back')}
        </Text>
      </Pressable>
      <Text accessibilityRole="header" style={[navStyles.title, { color: titleColor ?? theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {title}
      </Text>
      <View style={[navStyles.side, { justifyContent: 'flex-end' }]}>{right}</View>
    </View>
  );
}

const navStyles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  side: { flexDirection: 'row', alignItems: 'center', width: 80, minHeight: 44, gap: 5 },
  backIcon: { width: 32, height: 32, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', paddingHorizontal: 4 },
});
