import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs, useFocusEffect } from 'expo-router';
import { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarDays, HeartHandshake, LayoutGrid, UserRound } from 'lucide-react-native';
import { useVinnoliAppearance } from '../../src/context/AppContext';

type IconType = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

const ICONS: Record<string, { Icon: IconType; ta: string; en: string }> = {
  index: { Icon: LayoutGrid, ta: 'முகப்பு', en: 'Home' },
  jathagam: { Icon: UserRound, ta: 'ஜாதகம்', en: 'Jathagam' },
  calendar: { Icon: CalendarDays, ta: 'நாட்காட்டி', en: 'Calendar' },
  porutham: { Icon: HeartHandshake, ta: 'பொருத்தம்', en: 'Match' },
};

function TabItem({
  Icon,
  label,
  focused,
  onPress,
  onLongPress,
  width,
}: {
  Icon: IconType;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  width: number;
}) {
  const { theme, reduceMotion } = useVinnoliAppearance();
  const prog = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { prog.setValue(focused ? 1 : 0); return; }
    const transition = Animated.timing(prog, { toValue: focused ? 1 : 0, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    transition.start();
    return () => transition.stop();
  }, [focused, prog, reduceMotion]);

  const lift = prog.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5] });
  const scale = prog.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const inactive = prog.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      android_ripple={{ color: 'transparent' }}
      style={[styles.item, { width }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: lift }] }}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Animated.View style={{ opacity: inactive }}>
            <Icon color={theme.textMuted} size={22} strokeWidth={1.9} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: prog }]}>
            <Icon color="#FFF" size={22} strokeWidth={2.4} />
          </Animated.View>
        </Animated.View>
        <View style={{ width: width - 10, alignItems: 'center' }}>
          <Animated.View style={{ opacity: inactive }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.label, { color: theme.textMuted, fontWeight: '600' }]}>
              {label}
            </Text>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: prog }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.label, { color: '#FFF', fontWeight: '800' }]}>
              {label}
            </Text>
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

// Routes that live inside another tab's slot keep that tab highlighted.
const ALIAS: Record<string, string> = { panchangam: 'calendar' };

/** Replays a soft rise-and-fade every time a tab comes into focus, so each menu change feels like a transition. */
function FocusRise({ children }: { children: React.ReactNode }) {
  const { reduceMotion } = useVinnoliAppearance();
  const p = useRef(new Animated.Value(1)).current;
  useFocusEffect(
    React.useCallback(() => {
      if (reduceMotion) { p.setValue(1); return; }
      p.setValue(0);
      const transition = Animated.timing(p, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
      transition.start();
      return () => transition.stop();
    }, [p, reduceMotion])
  );
  return (
    <Animated.View style={{ flex: 1, opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }), transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { theme, t, dark, reduceMotion } = useVinnoliAppearance();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const [barW, setBarW] = useState(0);

  const routes = state.routes.filter((r) => {
    const opt = descriptors[r.key]?.options as { href?: unknown } | undefined;
    return !(opt && opt.href === null) && ICONS[r.name];
  });
  const activeName = state.routes[state.index]?.name ?? '';
  const highlighted = ALIAS[activeName] ?? activeName;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.name === highlighted));

  const margin = screenW < 380 ? 14 : 20;
  const outerW = Math.min(screenW - margin * 2, 420);
  const inner = barW || outerW;
  const tabW = inner / Math.max(routes.length, 1);

  const x = useRef(new Animated.Value(activeIdx * tabW)).current;
  useEffect(() => {
    const target = activeIdx * tabW;
    if (reduceMotion) { x.setValue(target); return; }
    const transition = Animated.spring(x, { toValue: target, friction: 12, tension: 130, useNativeDriver: true, isInteraction: false });
    transition.start();
    return () => transition.stop();
  }, [activeIdx, tabW, x, reduceMotion]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 2 }]}>
      <View
        onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}
        style={[
          styles.bar,
          {
            width: outerW,
            backgroundColor: theme.bgSurface,
            borderColor: theme.border,
            shadowOpacity: dark ? 0.55 : 0.16,
            shadowColor: dark ? '#000' : theme.accentBlue,
          },
        ]}
      >
        <Animated.View pointerEvents="none" style={[styles.pillWrap, { width: tabW - 6, transform: [{ translateX: Animated.add(x, 3) }] }]}>
          <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill} />
        </Animated.View>
        {routes.map((route) => {
          const meta = ICONS[route.name];
          const focused = route.name === highlighted;
          const onPress = () => {
            const evt = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (state.routes[state.index]?.key !== route.key && !evt.defaultPrevented) navigateToTab(route.key);
          };
          const onLongPress = () => emitter.emit({ type: 'tabLongPress', target: route.key });
          return <TabItem key={route.key} Icon={meta.Icon} label={t(meta.ta, meta.en)} focused={focused} onPress={onPress} onLongPress={onLongPress} width={tabW} />;
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { theme } = useVinnoliAppearance();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenLayout={({ children }) => <FocusRise>{children}</FocusRise>}
      screenOptions={{
        headerShown: false,
        animation: 'none',
        lazy: true,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: theme.bgCanvas },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="jathagam" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="panchangam" options={{ href: null }} />
      <Tabs.Screen name="porutham" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    height: 68,
    borderRadius: 34,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: Platform.OS === 'android' ? 16 : 0,
  },
  pillWrap: { position: 'absolute', top: 6, bottom: 6, left: 0 },
  pill: { flex: 1, borderRadius: 28 },
  item: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 3, fontSize: 12.5, textAlign: 'center', letterSpacing: -0.1 },
});
