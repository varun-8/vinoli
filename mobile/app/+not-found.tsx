import React from 'react';
import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '../src/components/AppText';
import { useVinnoli } from '../src/context/AppContext';

export default function NotFoundScreen() {
  const { theme, t } = useVinnoli();
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={[styles.container, { backgroundColor: theme.bgCanvas }]}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{t('பக்கம் கிடைக்கவில்லை', 'Page not found')}</Text>
        <Link href="/" style={styles.link}>
          <Text style={[styles.linkText, { color: theme.accentBlue }]}>{t('முகப்புக்குத் திரும்பு', 'Go back to Vinnoli')}</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 18, fontWeight: '700' },
  link: { marginTop: 15, paddingVertical: 10 },
  linkText: { fontSize: 14, fontWeight: '700' },
});
