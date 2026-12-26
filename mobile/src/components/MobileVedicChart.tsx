import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from './AppText';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { GRAHAS, GrahaId, RASIS } from '../vedic/constants';
import { GrahaPlacement } from '../vedic/strengths';
import { ThemePalette, useVinnoli, useVinnoliAppearance } from '../context/AppContext';
import { PlanetSheet } from './chart/PlanetSheet';

interface Props {
  title: string;
  subtitle?: string;
  centerTitle?: string;
  centerSub?: string;
  /** Extra small lines shown inside the centre box (rasi · star, date, place). */
  centerLines?: string[];
  /** Lagna degree label shown in the lagna cell. */
  lagnaDeg?: string;
  lagnaSign: number;
  positions: Record<string, number>;
  placements?: GrahaPlacement[];
  styleMode?: 'south' | 'north';
  /** Optional controlled selection (used by the interactive canvas). */
  selected?: GrahaId | null;
  onSelect?: (id: GrahaId | null) => void;
  /** Show the planet detail sheet when a planet is tapped (default). Off when the screen has its own inspector. */
  detailSheet?: boolean;
}

const SOUTH_CELLS: { row: number; col: number; sign: number }[] = [
  { row: 0, col: 0, sign: 11 },
  { row: 0, col: 1, sign: 0 },
  { row: 0, col: 2, sign: 1 },
  { row: 0, col: 3, sign: 2 },
  { row: 1, col: 3, sign: 3 },
  { row: 2, col: 3, sign: 4 },
  { row: 3, col: 3, sign: 5 },
  { row: 3, col: 2, sign: 6 },
  { row: 3, col: 1, sign: 7 },
  { row: 3, col: 0, sign: 8 },
  { row: 2, col: 0, sign: 9 },
  { row: 1, col: 0, sign: 10 },
];

const NORTH_CENTERS: Record<number, { x: number; y: number }> = {
  1: { x: 160, y: 84 },
  2: { x: 80, y: 36 },
  3: { x: 36, y: 84 },
  4: { x: 80, y: 160 },
  5: { x: 36, y: 236 },
  6: { x: 80, y: 284 },
  7: { x: 160, y: 236 },
  8: { x: 240, y: 284 },
  9: { x: 284, y: 236 },
  10: { x: 240, y: 160 },
  11: { x: 284, y: 84 },
  12: { x: 240, y: 36 },
};
/** Houses drawn as narrow triangles get less room than the four diamond houses. */
const NORTH_DIAMOND = new Set([1, 4, 7, 10]);

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const dignityMark = (d?: string) => (d === 'Exalted' ? '↑' : d === 'Debilitated' ? '↓' : '');

/** Opening effect: the chart gently flips in and fades up. No glow or background layers. */
function ChartIntro({ children, replayKey }: { children: React.ReactNode; replayKey: string }) {
  const { reduceMotion } = useVinnoliAppearance();
  const p = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) { p.setValue(1); return; }
    p.setValue(0);
    const intro = Animated.timing(p, { toValue: 1, duration: 255, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    intro.start();
    return () => intro.stop();
  }, [replayKey, p, reduceMotion]);
  const flip = p.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '0deg'] });
  const opacity = p.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' });
  const scale = p.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] });
  return <Animated.View style={{ opacity, transform: [{ perspective: 900 }, { rotateY: flip }, { scale }] }}>{children}</Animated.View>;
}

interface BodyProps {
  /** Text scale, derived from the chart's rendered width so it stays readable on any screen. */
  k: number;
  lang: 'ta' | 'en';
  theme: ThemePalette;
  centerTitle?: string;
  centerSub?: string;
  centerLines?: string[];
  lagnaDeg?: string;
  lagnaSign: number;
  styleMode: 'south' | 'north';
  bySign: Record<number, GrahaId[]>;
  placementMap: Map<string, GrahaPlacement>;
  aspectedHouses: Set<number>;
  selectedGraha: GrahaId | null;
  onPick: (gid: GrahaId) => void;
  northSize: number;
}

/** The chart drawing itself. Planets are plain coloured text (no fills); a selected planet gets an outline. */
const ChartBody = memo(function ChartBody({
  k,
  lang,
  theme,
  centerTitle,
  centerSub,
  centerLines,
  lagnaDeg,
  lagnaSign,
  styleMode,
  bySign,
  placementMap,
  aspectedHouses,
  selectedGraha,
  onPick,
  northSize,
}: BodyProps) {
  if (styleMode === 'north') {
    const u = northSize / 320;
    return (
      <View style={[styles.northWrap, { borderColor: theme.border, backgroundColor: theme.bgSurface }]}>
        <Svg viewBox="0 0 320 320" width={northSize} height={northSize}>
          <Rect x="2" y="2" width="316" height="316" fill="none" stroke={theme.textMuted} strokeOpacity={0.55} strokeWidth="1.6" />
          <Line x1="2" y1="2" x2="318" y2="318" stroke={theme.textMuted} strokeOpacity={0.55} strokeWidth="1.6" />
          <Line x1="318" y1="2" x2="2" y2="318" stroke={theme.textMuted} strokeOpacity={0.55} strokeWidth="1.6" />
          <Polygon points="160,2 318,160 160,318 2,160" fill="none" stroke={theme.textMuted} strokeOpacity={0.55} strokeWidth="1.6" />
          {Array.from({ length: 12 }, (_, idx) => {
            const house = idx + 1;
            const sign = (lagnaSign + idx) % 12;
            const c = NORTH_CENTERS[house];
            const isAspected = aspectedHouses.has(house);
            return (
              <React.Fragment key={house}>
                {isAspected ? <Circle cx={c.x} cy={c.y} r="30" fill={theme.accentBlue} fillOpacity={0.2} /> : null}
                {house === 1 ? <Circle cx={c.x} cy={c.y} r="30" fill="none" stroke={theme.accentBlue} strokeOpacity={0.5} strokeWidth="1.4" strokeDasharray="4 3" /> : null}
                <SvgText x={c.x} y={c.y - 25} textAnchor="middle" fill={theme.textMuted} fontSize={12} fontWeight="700">
                  {sign + 1}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
        <View style={styles.northTapLayer} pointerEvents="box-none">
          {Array.from({ length: 12 }, (_, idx) => {
            const house = idx + 1;
            const sign = (lagnaSign + idx) % 12;
            const c = NORTH_CENTERS[house];
            const grahas = bySign[sign] || [];
            const wide = NORTH_DIAMOND.has(house);
            const n = grahas.length;
            const pf = (wide ? (n > 4 ? 14 : n > 2 ? 16 : 18) : n > 2 ? 13 : n > 1 ? 15 : 17) * u;
            const boxW = (wide ? 96 : 64) * u;
            return (
              <View
                key={house}
                pointerEvents="box-none"
                style={{ position: 'absolute', left: c.x * u - boxW / 2, top: (c.y - 12) * u, width: boxW, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 5 * u, rowGap: 1 * u }}
              >
                {grahas.map((gid) => {
                  const g = GRAHAS[gid];
                  const pl = placementMap.get(gid);
                  const sel = selectedGraha === gid;
                  return (
                    <Pressable
                      key={gid}
                      onPress={(e) => {
                        e.stopPropagation();
                        onPick(gid);
                      }}
                      hitSlop={3}
                      style={[styles.grahaBtn, { borderColor: sel ? g.color : 'transparent' }]}
                    >
                      <Text style={{ fontSize: pf, fontWeight: '800', color: g.color }}>
                        {lang === 'ta' ? g.taShort : gid}
                        {dignityMark(pl?.dignity)}
                        {pl?.retrograde && gid !== 'Ra' && gid !== 'Ke' ? '℞' : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.gridBox, { borderColor: theme.textMuted + '88' }]}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={styles.row}>
          {[0, 1, 2, 3].map((col) => {
            if ((row === 1 || row === 2) && (col === 1 || col === 2)) {
              if (row === 1 && col === 1) {
                return (
                  <LinearGradient
                    key="center"
                    colors={[theme.accentBlueSoft, theme.bgSubtle]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.centerBox, { borderColor: theme.textMuted + '88' }]}
                  >
                    {centerTitle ? (
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 20 * k, fontWeight: '900', color: theme.accentBlue, textAlign: 'center' }}>
                        {centerTitle}
                      </Text>
                    ) : null}
                    {centerSub ? (
                      <Text numberOfLines={2} style={{ fontSize: 13 * k, fontWeight: '700', textAlign: 'center', marginTop: 3, color: theme.textPrimary }}>
                        {centerSub}
                      </Text>
                    ) : null}
                    {centerLines?.map((ln, i) => (
                      <Text key={i} numberOfLines={2} style={{ fontSize: 11.5 * k, textAlign: 'center', marginTop: 2, color: theme.textMuted }}>
                        {ln}
                      </Text>
                    ))}
                  </LinearGradient>
                );
              }
              return null;
            }

            const cell = SOUTH_CELLS.find((c) => c.row === row && c.col === col)!;
            const house = ((cell.sign - lagnaSign + 12) % 12) + 1;
            const isLagna = cell.sign === lagnaSign;
            const isAspected = aspectedHouses.has(house);
            const grahas = bySign[cell.sign] || [];
            const rasi = RASIS[cell.sign];
            const n = grahas.length;
            // Crowded signs shrink so every planet fits inside its own box without touching its neighbours.
            const pf = (n > 5 ? 11.5 : n > 4 ? 12.5 : n > 2 ? 14 : 16.5) * k;
            const showDeg = n <= 4;

            return (
              <View
                key={cell.sign}
                style={[
                  styles.cell,
                  {
                    borderColor: theme.textMuted + '66',
                    backgroundColor: isAspected ? theme.accentBlueSoft : isLagna ? theme.accentBlueSoft + 'AA' : theme.bgSurface,
                  },
                ]}
              >
                {/* top line: lagna mark on the left, house number on the right — never share space with planets */}
                <View style={styles.cellTop}>
                  <Text style={{ fontSize: 11 * k, fontWeight: '900', color: theme.accentBlue }} numberOfLines={1}>
                    {isLagna ? `ல${lagnaDeg ? ' ' + lagnaDeg : ''}` : ''}
                  </Text>
                  <Text style={{ fontSize: 12 * k, fontWeight: '800', color: theme.textMuted }}>{house}</Text>
                </View>
                <View style={styles.grahaWrap}>
                  {grahas.map((gid) => {
                    const g = GRAHAS[gid];
                    const pl = placementMap.get(gid);
                    const deg = showDeg && pl ? String(Math.floor(pl.degInSign)).padStart(2, '0') : '';
                    const sel = selectedGraha === gid;
                    return (
                      <Pressable
                        key={gid}
                        onPress={(e) => {
                          e.stopPropagation();
                          onPick(gid);
                        }}
                        hitSlop={2}
                        style={[styles.grahaBtn, { borderColor: sel ? g.color : 'transparent' }]}
                      >
                        <Text style={{ fontSize: pf, fontWeight: '800', color: g.color }} numberOfLines={1}>
                          {lang === 'ta' ? g.taShort : gid}
                          {dignityMark(pl?.dignity)}
                          {deg ? <Text style={{ fontSize: pf * 0.62, fontWeight: '700', color: theme.textMuted }}>{` ${deg}°`}</Text> : null}
                          {pl?.retrograde && gid !== 'Ra' && gid !== 'Ke' ? '℞' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={{ fontSize: 10 * k, fontWeight: '700', color: theme.textMuted, textAlign: 'right' }} numberOfLines={1}>
                  {lang === 'ta' ? rasi.ta.slice(0, 4) : rasi.code}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
});

export function MobileVedicChart({
  title,
  subtitle,
  centerTitle,
  centerSub,
  centerLines,
  lagnaDeg,
  lagnaSign,
  positions,
  placements,
  styleMode = 'south',
  selected,
  onSelect,
  detailSheet = true,
}: Props) {
  const { lang, theme, t, chart } = useVinnoli();
  const { width } = useWindowDimensions();
  const [internalSel, setInternalSel] = useState<GrahaId | null>(null);
  const [showList, setShowList] = useState(false);
  const [cw, setCw] = useState(0);
  const selectedGraha = selected !== undefined ? selected : internalSel;
  const setSelectedGraha = (value: GrahaId | null) => {
    if (onSelect) onSelect(value);
    if (selected === undefined) setInternalSel(value);
  };
  const pick = (gid: GrahaId) => {
    if (gid !== 'La') setSelectedGraha(selectedGraha === gid ? null : gid);
  };

  const placementMap = useMemo(() => {
    const m = new Map<string, GrahaPlacement>();
    (placements ?? chart.placements).forEach((p) => m.set(p.id, p));
    return m;
  }, [placements, chart.placements]);

  const selectedPlacement = selectedGraha && placements ? placementMap.get(selectedGraha) : undefined;
  const aspectedHouses = useMemo(() => new Set<number>(selectedPlacement?.drishtiHouses || []), [selectedPlacement]);

  const bySign = useMemo(() => {
    const out: Record<number, GrahaId[]> = {};
    for (let i = 0; i < 12; i++) out[i] = [];
    for (const [id, sign] of Object.entries(positions)) {
      if (out[sign]) out[sign].push(id as GrahaId);
    }
    return out;
  }, [positions]);

  // Adaptive sizing: text grows with the rendered chart width (≈ 1.0 at 300 px).
  const inner = cw > 0 ? cw : width - 32 - 20;
  const k = clamp(inner / 300, 0.95, 1.8);

  const banner =
    !detailSheet && selectedPlacement ? (
      <View style={[styles.drishtiBanner, { backgroundColor: theme.accentBlueSoft }]}>
        <Text style={[styles.drishtiText, { color: theme.accentBlue }]}>
          {lang === 'ta' ? selectedPlacement.ta : selectedPlacement.en} {t('பார்வை → வீடுகள்:', 'Drishti → Houses')}{' '}
          {selectedPlacement.drishtiHouses.join(', ')}
        </Text>
      </View>
    ) : null;

  return (
    <>
      <ChartIntro replayKey={`${title}|${styleMode}`}>
        <Pressable
          onPress={() => setSelectedGraha(null)}
          onLayout={(e: LayoutChangeEvent) => setCw(Math.round(e.nativeEvent.layout.width - 20))}
          style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          <ChartBody
            k={k}
            lang={lang}
            theme={theme}
            centerTitle={centerTitle}
            centerSub={centerSub}
            centerLines={centerLines}
            lagnaDeg={lagnaDeg}
            lagnaSign={lagnaSign}
            styleMode={styleMode}
            bySign={bySign}
            placementMap={placementMap}
            aspectedHouses={aspectedHouses}
            selectedGraha={selectedGraha}
            onPick={pick}
            northSize={inner}
          />
          {banner}
          {placements ? (
            <Text style={[styles.hintLine, { color: theme.textMuted }]}>
              {t('↑ உச்சம் · ↓ நீசம் · ℞ வக்ரம் — கிரகத்தைத் தொட்டால் விவரம் தெரியும்', '↑ exalted · ↓ debilitated · ℞ retrograde — tap a planet for details')}
            </Text>
          ) : null}
        </Pressable>
      </ChartIntro>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showList }}
        onPress={() => setShowList(v => !v)}
        style={{ minHeight: 46, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: theme.accentBlueSoft }}>
        <Text style={{ color: theme.accentBlue, fontWeight: '700' }}>
          {showList ? t('பட்டியலை மூடு', 'Hide list') : t('வீடு வாரியாகக் காண்க', 'View placements by house')}
        </Text>
      </Pressable>
      {showList && <View style={{ paddingHorizontal: 14, backgroundColor: theme.bgSurface, borderRadius: 18 }}>
        {Array.from({ length: 12 }, (_, i) => {
          const sign = (lagnaSign + i) % 12;
          const planets = bySign[sign].filter(id => id !== 'La');
          return <View key={sign} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderBottomWidth: i === 11 ? 0 : StyleSheet.hairlineWidth, borderColor: theme.border }}>
            <Text style={{ flex: 1, color: theme.textPrimary, fontWeight: '700', fontSize: 16 }}>{i + 1} · {RASIS[sign][lang]}</Text>
            <View style={{ flex: 1, alignItems: 'stretch' }}>
              {!planets.length && <Text style={{ textAlign: 'right', color: theme.textMuted }}>—</Text>}
              {planets.map(id => {
                const p = placementMap.get(id);
                return <Pressable key={id} accessibilityRole="button" onPress={() => pick(id)} style={{ minHeight: 46, justifyContent: 'center' }}>
                  <Text style={{ textAlign: 'right', fontSize: 16, color: theme.accentBlue, fontWeight: '700' }}>
                    {p?.[lang] ?? id}{placements && p ? ' · ' + Math.floor(p.degInSign * 100) / 100 + '°' : ''}
                  </Text>
                </Pressable>;
              })}
            </View>
          </View>;
        })}
      </View>}

      {detailSheet ? (
        <PlanetSheet
          id={selectedGraha}
          onClose={() => setSelectedGraha(null)}
          placements={placements ?? chart.placements}
          varga={
            !placements && selectedGraha && positions[selectedGraha] !== undefined
              ? { title, sign: positions[selectedGraha], house: ((positions[selectedGraha] - lagnaSign + 12) % 12) + 1 }
              : undefined
          }
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 10 },
  headerRow: { marginBottom: 10, paddingHorizontal: 4, paddingTop: 2 },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  gridBox: { borderWidth: 1.5, borderRadius: 14, overflow: 'hidden', aspectRatio: 1, position: 'relative' },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, borderWidth: 0.75, paddingHorizontal: 4, paddingVertical: 3, justifyContent: 'space-between', position: 'relative', overflow: 'hidden' },
  cellTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  centerBox: { position: 'absolute', left: '25%', top: 0, width: '50%', height: '200%', borderWidth: 0.75, justifyContent: 'center', alignItems: 'center', padding: 8, zIndex: 2 },
  grahaWrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, rowGap: 1, flexShrink: 1, alignItems: 'center' },
  hintLine: { fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 10, lineHeight: 17 },
  grahaBtn: { paddingHorizontal: 2, borderRadius: 6, borderWidth: 1, maxWidth: '100%' },
  northWrap: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  northTapLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  drishtiBanner: { marginTop: 10, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  drishtiText: { fontSize: 13, fontWeight: '700' },
});
