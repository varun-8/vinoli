import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { CalendarDays, Calendar, HeartHandshake, LayoutGrid, UserRound } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';

type IconType = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

const ICONS: Record<string, { Icon: IconType; ta: string; en: string }> = {
  index: { Icon: LayoutGrid, ta: 'முகப்பு', en: 'Home' },
  jathagam: { Icon: UserRound, ta: 'ஜாதகம்', en: 'Jathagam' },
  calendar: { Icon: CalendarDays, ta: 'நாட்காட்டி', en: 'Calendar' },
  panchangam: { Icon: Calendar, ta: 'பஞ்சாங்கம்', en: 'Almanac' },
  porutham: { Icon: HeartHandshake, ta: 'பொருத்தம்', en: 'Match' },
};

function TabItem({
  Icon,
  label,
  focused,
  onPress,
  onLongPress,
  width,
  compact,
}: {
  Icon: IconType;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  width: number;
  compact: boolean;
}) {
  const { theme } = useVinnoli();
  const prog = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(prog, {
      toValue: focused ? 1 : 0,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [focused, prog]);

  const lift = prog.interpolate({ inputRange: [0, 1], outputRange: [0, -2] });
  const scale = prog.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const color = focused ? theme.accentBlue : theme.textMuted;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      android_ripple={{ color: 'transparent' }}
      style={[styles.item, { width }]}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: lift }] }}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Icon color={color} size={compact ? 20 : 22} strokeWidth={focused ? 2.4 : 1.9} />
        </Animated.View>
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            { color, fontSize: compact ? 9.5 : 10.5, fontWeight: focused ? '800' : '600' },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { theme, t, dark } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const [barW, setBarW] = useState(0);

  // only routes that are not hidden (href: null)
  const routes = state.routes.filter((r) => {
    const opt = descriptors[r.key]?.options as { href?: unknown } | undefined;
    return !(opt && opt.href === null) && ICONS[r.name];
  });
  const activeKey = state.routes[state.index]?.key;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.key === activeKey));

  const margin = screenW < 380 ? 12 : 16;
  const maxW = 460;
  const outerW = Math.min(screenW - margin * 2, maxW);
  const inner = barW || outerW;
  const tabW = inner / Math.max(routes.length, 1);
  const compact = tabW < 66;

  const x = useRef(new Animated.Value(activeIdx * tabW)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: activeIdx * tabW, friction: 11, tension: 120, useNativeDriver: true }).start();
  }, [activeIdx, tabW, x]);

  const onLayout = (e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width);

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]}
    >
      <View
        onLayout={onLayout}
        style={[
          styles.bar,
          {
            width: outerW,
            backgroundColor: theme.bgSurface,
            borderColor: theme.border,
            shadowOpacity: dark ? 0.5 : 0.14,
            shadowColor: dark ? '#000' : '#1B1F3B',
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            { width: tabW - 10, backgroundColor: theme.bgSubtle, borderWidth: 1, borderColor: theme.border, transform: [{ translateX: Animated.add(x, 5) }] },
          ]}
        />
        {routes.map((route) => {
          const meta = ICONS[route.name];
          const focused = route.key === activeKey;
          const onPress = () => {
            const evt = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !evt.defaultPrevented) navigateToTab(route.key);
          };
          const onLongPress = () => emitter.emit({ type: 'tabLongPress', target: route.key });
          return (
            <TabItem
              key={route.key}
              Icon={meta.Icon}
              label={t(meta.ta, meta.en)}
              focused={focused}
              onPress={onPress}
              onLongPress={onLongPress}
              width={tabW}
              compact={compact}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { theme } = useVinnoli();

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        sceneStyle: { backgroundColor: theme.bgCanvas },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="jathagam" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="panchangam" />
      <Tabs.Screen name="porutham" />
      <Tabs.Screen name="varga" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    height: 70,
    borderRadius: 35,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 22,
    elevation: Platform.OS === 'android' ? 14 : 0,
  },
  pill: { position: 'absolute', top: 6, bottom: 6, left: 0, borderRadius: 29 },
  item: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 3, letterSpacing: -0.1 },
});
