import React from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { CalendarDays, ChartNoAxesCombined, HeartHandshake, House } from 'lucide-react-native';
import { Text } from '../../src/components/AppText';
import { useVinnoliAppearance } from '../../src/context/AppContext';

const ICONS = {
  index: { Icon: House, ta: 'முகப்பு', en: 'Home' },
  jathagam: { Icon: ChartNoAxesCombined, ta: 'ஜாதகம்', en: 'Jathagam' },
  calendar: { Icon: CalendarDays, ta: 'நாட்காட்டி', en: 'Calendar' },
  porutham: { Icon: HeartHandshake, ta: 'பொருத்தம்', en: 'Match' },
};

const ALIAS: Record<string, keyof typeof ICONS> = { panchangam: 'calendar' };

function navIcon(name: string) {
  return Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name as keyof typeof ICONS] : undefined;
}

function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const { theme, t, dark } = useVinnoliAppearance();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const active = state.routes[state.index]?.name ?? '';
  const highlighted = ALIAS[active] ?? active;
  const margin = width < 380 ? 12 : 20;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 2 }]}>
      <View accessibilityRole="tablist" style={[
        styles.bar,
        { width: Math.max(0, Math.min(width - 2 * margin, 420)), backgroundColor: theme.bgSurface,
          borderColor: theme.border, shadowOpacity: dark ? 0.28 : 0.12 },
      ]}>
        {state.routes.map((route) => {
          const meta = navIcon(route.name);
          const options = descriptors[route.key]?.options as { href?: unknown } | undefined;
          if (!meta || options?.href === null) return null;
          const focused = route.name === highlighted;
          const label = t(meta.ta, meta.en);
          const tint = focused ? theme.accentBlue : theme.textMuted;
          const Icon = meta.Icon;
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const evt = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (state.routes[state.index]?.key !== route.key && !evt.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.75 : 1 }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
            >
              <View style={[styles.iconWell, focused && { backgroundColor: theme.accentBlueSoft }]}>
                <Icon color={tint} size={21} strokeWidth={focused ? 2.3 : 1.8} />
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}
                style={[styles.label, { color: tint, fontWeight: focused ? '800' : '600' }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { theme, reduceMotion } = useVinnoliAppearance();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'fade',
        lazy: true,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: theme.bgCanvas },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="jathagam" />
      <Tabs.Screen name="calendar" />
      {/* Keep it routable; the custom tab bar omits it and highlights Calendar. */}
      <Tabs.Screen name="panchangam" />
      <Tabs.Screen name="porutham" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    shadowColor: '#0A1024',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: Platform.OS === 'android' ? 6 : 0,
  },
  item: { flex: 1, minHeight: 54, minWidth: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  iconWell: { width: 44, height: 30, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 3, fontSize: 10.5, textAlign: 'center', width: '100%' },
});
