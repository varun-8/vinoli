import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ChevronRight, MessageSquareText } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoli } from '../context/AppContext';
import { PressScale } from './ui';
import { isAiEnabled, useAiConfig } from '../services/aiConfig';

/** Entry card on the Jathagam tab that opens the full AI-prompt builder screen. */
export function AiExportCard() {
  const { theme, t } = useVinnoli();
  const router = useRouter();
  const { config, loaded } = useAiConfig();
  const inApp = isAiEnabled(config);
  if (!loaded) return null; // never flash the copy-prompt wording before the saved key is read
  return (
    <PressScale onPress={() => router.push(inApp ? '/ai-chat' : '/ai-prompt')} scaleTo={0.98}>
      <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.icon}>
          <MessageSquareText size={22} color="#FFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{inApp ? t('AI ஜோதிடம்', 'AI Jyotish') : t('AI ஜோதிட ப்ராம்ப்ட்', 'AI Astrology Prompt')}</Text>
          <Text style={styles.sub}>
            {inApp
              ? t('தொழில், திருமணம், தசை… பலன்களை ஆப்பிலேயே பெறுங்கள்', 'Career, marriage, dasha… get your predictions right inside the app')
              : t(
                  'முழு ஜாதகம் + கோசாரம் + தோஷம் + பரிகாரம் — ஒரே உரையாக நகலெடு',
                  'Full chart + transits + doshas + remedies, copied as one prompt'
                )}
          </Text>
        </View>
        <ChevronRight size={20} color="#FFF" />
      </LinearGradient>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.88)', fontSize: 12, lineHeight: 17, marginTop: 2 },
});
