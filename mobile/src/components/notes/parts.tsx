import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoliAppearance } from '../../context/AppContext';
import { GRAHAS, PlanetId } from '../../vedic/constants';
import type { Pair } from './content';

export function Glyph({ id, size = 40 }: { id: PlanetId; size?: number }) {
  const g = GRAHAS[id];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#FFF', fontSize: size * 0.4, fontWeight: '800' }}>{g.taShort}</Text>
    </View>
  );
}

export function Bullets({ items, kind, tamil, color, dark }: { items: Pair[]; kind: 'do' | 'dont' | 'dot'; tamil: boolean; color: string; dark?: boolean }) {
  const { theme } = useVinnoliAppearance();
  return (
    <View style={{ gap: 10 }}>
      {items.map((it, i) => (
        <View key={i} style={styles.bullet}>
          <View style={[styles.bulletIcon, { backgroundColor: color + '22' }]}>
            {kind === 'do' ? <Check size={13} color={color} strokeWidth={3} /> : kind === 'dont' ? <X size={13} color={color} strokeWidth={3} /> : <View style={[styles.dotMark, { backgroundColor: color }]} />}
          </View>
          <Text style={[styles.bulletTxt, { color: dark ? '#F4F1FF' : theme.textPrimary }]}>{tamil ? it[0] : it[1]}</Text>
        </View>
      ))}
    </View>
  );
}

export function Fact({ cap, value, dark }: { cap: string; value: string; dark?: boolean }) {
  const { theme } = useVinnoliAppearance();
  return (
    <View style={[styles.fact, { backgroundColor: dark ? 'rgba(255,255,255,0.07)' : theme.bgSubtle }]}>
      <Text style={[styles.factCap, { color: dark ? 'rgba(244,241,255,0.62)' : theme.textMuted }]}>{cap}</Text>
      <Text style={[styles.factVal, { color: dark ? '#F4F1FF' : theme.textPrimary }]} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

export function CardHead({ icon, color, title, dark }: { icon: React.ReactNode; color: string; title: string; dark?: boolean }) {
  const { theme } = useVinnoliAppearance();
  return (
    <View style={styles.cardHead}>
      <View style={[styles.headIcon, { backgroundColor: color + '22' }]}>{icon}</View>
      <Text style={[styles.cardTitle, { color: dark ? '#F4F1FF' : theme.textPrimary }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  dotMark: { width: 7, height: 7, borderRadius: 4 },
  bulletTxt: { flex: 1, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  fact: { flex: 1, borderRadius: 16, padding: 12, gap: 3 },
  factCap: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  factVal: { fontSize: 13.5, fontWeight: '700', lineHeight: 18 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
});
