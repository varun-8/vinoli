import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { Text } from './AppText';
import { useVinnoliAppearance } from '../context/AppContext';
import { PressScale } from './ui';
import { SkyCardBackground } from './jathagam/SkyCardBackground';
import { isAiEnabled, useAiConfig } from '../services/aiConfig';

/** Entry card on the Jathagam tab: opens the in-app AI astrologer, or the copy-prompt builder when no key is set. */
export function AiExportCard() {
  const { t } = useVinnoliAppearance();
  const router = useRouter();
  const { config, loaded } = useAiConfig();
  const inApp = isAiEnabled(config);
  if (!loaded) return null; // never flash the copy-prompt wording before the saved key is read
  const chips = inApp
    ? [t('தொழில்', 'Career'), t('திருமணம்', 'Marriage'), t('தசை', 'Dasha'), t('ஆரோக்கியம்', 'Health')]
    : [t('ஜாதகம்', 'Chart'), t('கோசாரம்', 'Transits'), t('தோஷம்', 'Doshas'), t('பரிகாரம்', 'Remedies')];
  return (
    <PressScale onPress={() => router.push(inApp ? '/ai-chat' : '/ai-prompt')} scaleTo={0.98} accessibilityRole="button">
      <LinearGradient colors={['#1B1540', '#3A2A7A', '#1B1540']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <SkyCardBackground />
        <View style={styles.head}>
          <LinearGradient colors={['#FDE68A', '#F59E0B']} style={styles.icon}>
            <Sparkles size={19} color="#3B2A00" strokeWidth={2.4} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {inApp ? t('AI ஜோதிடம்', 'AI Jyotish') : t('AI ஜோதிட ப்ராம்ப்ட்', 'AI Astrology Prompt')}
            </Text>
            <Text style={styles.sub} numberOfLines={2}>
              {inApp ? t('உங்கள் ஜாதகத்தைப் பற்றி ஆப்பிலேயே கேளுங்கள்', 'Ask about your chart, right inside the app') : t('முழு ஜாதகத்தை ஒரே உரையாக நகலெடு', 'Copy your full chart as one prompt')}
            </Text>
          </View>
          <View style={styles.go}>
            <ArrowRight size={16} color="#FFF" strokeWidth={2.6} />
          </View>
        </View>
        <View style={styles.chips}>
          {chips.map((c) => (
            <View key={c} style={styles.chip}>
              <Text style={styles.chipTxt}>{c}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 12, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.2)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFF', fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  sub: { color: 'rgba(255,255,255,0.78)', fontSize: 12, lineHeight: 17, marginTop: 1 },
  go: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.2)' },
  chipTxt: { color: '#FFE9A8', fontSize: 11, fontWeight: '700' },
});
