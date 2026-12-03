import React from 'react';
import { Tabs } from 'expo-router';
import { Calendar, CalendarDays, HeartHandshake, Home, Layers } from 'lucide-react-native';
import { useVinnoli } from '../../src/context/AppContext';

export default function TabLayout() {
  const { theme, t } = useVinnoli();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accentBlue,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          position: 'absolute',
          bottom: 14,
          left: 14,
          right: 14,
          height: 64,
          borderRadius: 28,
          backgroundColor: theme.bgSurface,
          borderTopWidth: 0.5,
          borderWidth: 0.5,
          borderColor: theme.border,
          paddingBottom: 8,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.32,
          shadowRadius: 16,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: -0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('முகப்பு', 'Home'),
          tabBarIcon: ({ color, size }) => <Home color={color} size={size - 3} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t('நாட்காட்டி', 'Calendar'),
          tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size - 3} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="panchangam"
        options={{
          title: t('பஞ்சாங்கம்', 'Almanac'),
          tabBarIcon: ({ color, size }) => <Calendar color={color} size={size - 3} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="porutham"
        options={{
          title: t('பொருத்தம்', 'Match'),
          tabBarIcon: ({ color, size }) => <HeartHandshake color={color} size={size - 3} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen
        name="varga"
        options={{
          title: t('ஆய்வு', 'Analysis'),
          tabBarIcon: ({ color, size }) => <Layers color={color} size={size - 3} strokeWidth={2} />,
        }}
      />
      <Tabs.Screen name="newchart" options={{ href: null }} />
    </Tabs>
  );
}
