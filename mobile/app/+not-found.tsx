import React from 'react';
import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { Compass } from 'lucide-react-native';
import { Card } from '../src/components/ui';
import { useVinnoli } from '../src/context/AppContext';

export default function NotFoundScreen() {
  const { theme, t } = useVinnoli();
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { backgroundColor: theme.bgCanvas }]}>
        <Card style={styles.panel}>
          <Compass size={28} color={theme.accentBlue} strokeWidth={1.8} />
          <Text accessibilityRole="header" style={[styles.title, { color: theme.textPrimary }]}>
            {t('பக்கம் கிடைக்கவில்லை', 'Page not found')}
          </Text>
          <Link href="/" style={[styles.link, { backgroundColor: theme.accentBlueSoft }]}>
            <Text style={[styles.linkText, { color: theme.accentBlue }]}>{t('முகப்புக்குத் திரும்பு', 'Go back to Vinnoli')}</Text>
          </Link>
        </Card>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  panel: { width: '100%', maxWidth: 380, padding: 24, gap: 14, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  link: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 },
  linkText: { fontSize: 14, fontWeight: '700' },
});
