import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { Moon, Sun } from 'lucide-react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';
import type { PanchangamResult } from '../../vedic/panchangam';

/** "06:30 pm" / "6:30 PM" -> 18.5 (hours since midnight). */
function toHours(s: string): number {
  const m = /(\d{1,2}):(\d{2})\s*([ap]m)?/i.exec(s);
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (/p/i.test(m[3] ?? '')) h += 12;
  else if (!m[3]) h = Number(m[1]);
  return h + Number(m[2]) / 60;
}

const SIZE = 280;
const C = SIZE / 2;
// 12:00 at the top, 00:00 at the bottom, clockwise: 6am left → noon top → 6pm right.
const angle = (h: number) => ((h - 12) / 24) * 360;
const pt = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};
function arc(r: number, h1: number, h2: number): string {
  let a1 = angle(h1);
  let a2 = angle(h2);
  if (a2 <= a1) a2 += 360;
  const s = pt(r, a1);
  const e = pt(r, a2);
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${e.x} ${e.y}`;
}

function nowHours(tz: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    const [h, m] = parts.split(':').map(Number);
    return (h % 24) + m / 60;
  } catch {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
}

export interface DialStatus {
  tone: 'good' | 'avoid' | 'neutral';
  ta: string;
  en: string;
}

/** A 24-hour ring: day/night, inauspicious bands outside, good windows inside, and a live "now" marker. */
export function DayDial({ p, live, centerTop, centerBottom, onStatus }: { p: PanchangamResult; live: boolean; centerTop: string; centerBottom: string; onStatus?: (s: DialStatus | null) => void }) {
  const { theme, t } = useVinnoli();
  const [now, setNow] = useState(() => nowHours(p.timezone));
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(nowHours(p.timezone)), 30000);
    return () => clearInterval(id);
  }, [live, p.timezone]);

  const win = (w: { start: string; end: string }) => ({ a: toHours(w.start), b: toHours(w.end) });
  const sunrise = toHours(p.sunrise);
  const sunset = toHours(p.sunset);
  const avoid = useMemo(
    () => [
      { ...win(p.rahuKalam), color: theme.rose, ta: 'ராகு காலம்', en: 'Rahu Kalam' },
      { ...win(p.yamagandam), color: theme.amber, ta: 'எமகண்டம்', en: 'Yamagandam' },
      { ...win(p.kuligai), color: theme.indigo, ta: 'குளிகை', en: 'Kuligai' },
    ],
    [p, theme.rose, theme.amber, theme.indigo]
  );
  const good = useMemo(
    () => [
      { ...win(p.abhijit), color: theme.gold, ta: 'அபிஜித்', en: 'Abhijit' },
      ...[...p.gowriNallaNeram, ...p.gowriNight].filter((s) => s.quality === 'good').map((s) => ({ a: toHours(s.startTime), b: toHours(s.endTime), color: theme.green, ta: 'கௌரி நல்ல நேரம்', en: 'Gowri good time' })),
    ],
    [p, theme.gold, theme.green]
  );

  const inside = (h: number, a: number, b: number) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const status: DialStatus | null = useMemo(() => {
    if (!live) return null;
    const bad = avoid.find((w) => inside(now, w.a, w.b));
    if (bad) return { tone: 'avoid', ta: `${bad.ta} நடக்கிறது — புதிய தொடக்கம் தவிர்க்கவும்`, en: `${bad.en} is running — avoid new starts` };
    const ok = good.find((w) => inside(now, w.a, w.b));
    if (ok) return { tone: 'good', ta: `${ok.ta} — நல்ல நேரம்`, en: `${ok.en} — a good time` };
    return { tone: 'neutral', ta: 'இப்போது சாதாரண நேரம்', en: 'An ordinary time right now' };
  }, [live, now, avoid, good]);
  useEffect(() => {
    onStatus?.(status);
  }, [status, onStatus]);

  const marker = pt(104, angle(now));
  const isDay = now >= sunrise && now < sunset;

  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE}>
        {/* night base, day arc on top */}
        <Circle cx={C} cy={C} r={104} stroke={theme.bgSubtle} strokeWidth={16} fill="none" />
        <Path d={arc(104, sunrise, sunset)} stroke={theme.amberSoft} strokeWidth={16} fill="none" />
        {/* inauspicious bands */}
        {avoid.map((w) => (
          <Path key={w.en} d={arc(104, w.a, w.b)} stroke={w.color} strokeWidth={16} fill="none" strokeLinecap="butt" />
        ))}
        {/* good windows — inner ring */}
        <Circle cx={C} cy={C} r={84} stroke={theme.bgSubtle} strokeWidth={8} fill="none" />
        {good.map((w, i) => (
          <Path key={`${w.en}-${i}`} d={arc(84, w.a, w.b)} stroke={w.color} strokeWidth={8} fill="none" />
        ))}
        {/* hour ticks */}
        {[0, 6, 12, 18].map((h) => {
          const q = pt(64, angle(h));
          return (
            <SvgText key={h} x={q.x} y={q.y + 4} textAnchor="middle" fontSize={10} fontWeight="700" fill={theme.textMuted}>
              {h === 0 ? '12a' : h === 12 ? '12p' : h === 6 ? '6a' : '6p'}
            </SvgText>
          );
        })}
        {/* now marker */}
        {live ? (
          <G>
            <Circle cx={marker.x} cy={marker.y} r={11} fill={theme.bgSurface} stroke={theme.accentBlue} strokeWidth={3} />
            <Circle cx={marker.x} cy={marker.y} r={4} fill={theme.accentBlue} />
          </G>
        ) : null}
      </Svg>
      <View style={styles.center} pointerEvents="none">
        {isDay ? <Sun size={18} color={theme.gold} /> : <Moon size={18} color={theme.indigo} />}
        <Text style={[styles.cTop, { color: theme.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {centerTop}
        </Text>
        <Text style={[styles.cBottom, { color: theme.textMuted }]} numberOfLines={2}>
          {centerBottom}
        </Text>
      </View>
      <View style={styles.legend}>
        {[
          [theme.rose, t('ராகு', 'Rahu')],
          [theme.amber, t('எமம்', 'Yama')],
          [theme.indigo, t('குளிகை', 'Kuligai')],
          [theme.gold, t('அபிஜித்', 'Abhijit')],
          [theme.green, t('கௌரி', 'Gowri')],
        ].map(([c, label]) => (
          <View key={label} style={styles.lg}>
            <View style={[styles.dot, { backgroundColor: c }]} />
            <Text style={[styles.lgText, { color: theme.textMuted }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  center: { position: 'absolute', top: 88, left: 0, right: 0, height: 100, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 86, gap: 2 },
  cTop: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  cBottom: { fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  lg: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  lgText: { fontSize: 11, fontWeight: '700' },
});
