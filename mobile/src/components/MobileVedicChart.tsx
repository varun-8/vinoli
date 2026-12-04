import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from './AppText';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Maximize2, X } from 'lucide-react-native';
import { GRAHAS, GrahaId, RASIS } from '../vedic/constants';
import { GrahaPlacement } from '../vedic/strengths';
import { ThemePalette, useVinnoli } from '../context/AppContext';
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
  /** Hide the "view large" button (e.g. when the chart is already full-size). */
  hideExpand?: boolean;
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

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const dignityMark = (d?: string) => (d === 'Exalted' ? '↑' : d === 'Debilitated' ? '↓' : '');

/** Glow bloom around the chart when it opens: a soft halo expands and fades while the card settles in. */
function GlowFrame({ children, accent, replayKey, radius = 22 }: { children: React.ReactNode; accent: string; replayKey: string; radius?: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [replayKey, p]);

  const halo = p.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 0] });
  const ring = p.interpolate({ inputRange: [0, 0.25, 0.8, 1], outputRange: [0, 1, 0.5, 0] });
  const haloScale = p.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] });
  const cardOpacity = p.interpolate({ inputRange: [0, 0.22], outputRange: [0, 1], extrapolate: 'clamp' });
  const cardScale = p.interpolate({ inputRange: [0, 0.6], outputRange: [0.94, 1], extrapolate: 'clamp' });

  const fill = (inset: number) => ({ position: 'absolute' as const, top: -inset, left: -inset, right: -inset, bottom: -inset });
  return (
    <View>
      <Animated.View pointerEvents="none" style={[fill(22), { borderRadius: radius + 22, backgroundColor: accent + '22', opacity: halo, transform: [{ scale: haloScale }] }]} />
      <Animated.View pointerEvents="none" style={[fill(10), { borderRadius: radius + 10, backgroundColor: accent + '40', opacity: halo, transform: [{ scale: haloScale }] }]} />
      <Animated.View pointerEvents="none" style={[fill(1), { borderRadius: radius + 1, borderWidth: 2, borderColor: accent, opacity: ring }]} />
      <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>{children}</Animated.View>
    </View>
  );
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

/** The chart drawing itself. */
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
                <SvgText x={c.x} y={c.y - 22} textAnchor="middle" fill={theme.textMuted} fontSize={12.5} fontWeight="700">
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
            const u = northSize / 320;
            const pf = (grahas.length > 4 ? 13.5 : grahas.length > 2 ? 15.5 : 18) * u;
            return (
              <View
                key={house}
                pointerEvents="box-none"
                style={{ position: 'absolute', left: (c.x - 46) * u, top: (c.y - 14) * u, width: 92 * u, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3 }}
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
                      style={[styles.grahaBtn, { backgroundColor: g.color + (sel ? '40' : '1C'), borderColor: sel ? g.color : 'transparent' }]}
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
                      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20 * k, fontWeight: '900', color: theme.accentBlue, textAlign: 'center' }}>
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
            // Crowded signs shrink a little so every planet still fits inside its box.
            const pf = (grahas.length > 4 ? 12.5 : grahas.length > 2 ? 14.5 : 17) * k;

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
                {isLagna ? <View style={[styles.lagnaCorner, { borderTopColor: theme.accentBlue, borderTopWidth: 18 * k, borderRightWidth: 18 * k }]} /> : null}
                {isLagna ? <Text style={[styles.lagnaTag, { color: '#FFF', fontSize: 9.5 * k }]}>ல</Text> : null}
                <Text style={{ fontSize: 12 * k, textAlign: 'right', fontWeight: '800', color: theme.textMuted }}>{house}</Text>
                <View style={styles.grahaWrap}>
                  {grahas.map((gid) => {
                    const g = GRAHAS[gid];
                    const pl = placementMap.get(gid);
                    const deg = pl ? String(Math.floor(pl.degInSign)).padStart(2, '0') : '';
                    const sel = selectedGraha === gid;
                    return (
                      <Pressable
                        key={gid}
                        onPress={(e) => {
                          e.stopPropagation();
                          onPick(gid);
                        }}
                        hitSlop={3}
                        style={[styles.grahaBtn, { backgroundColor: g.color + (sel ? '40' : '1C'), borderColor: sel ? g.color : 'transparent' }]}
                      >
                        <Text style={{ fontSize: pf, fontWeight: '800', color: g.color }}>
                          {lang === 'ta' ? g.taShort : gid}
                          {dignityMark(pl?.dignity)}
                          {deg ? <Text style={{ fontSize: pf * 0.66, fontWeight: '700', color: theme.textMuted }}> {deg}°</Text> : null}
                          {pl?.retrograde && gid !== 'Ra' && gid !== 'Ke' ? '℞' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.cellFoot}>
                  <Text style={{ fontSize: 11 * k, fontWeight: '800', color: theme.accentBlue }} numberOfLines={1}>
                    {isLagna ? `ல${lagnaDeg ? ' ' + lagnaDeg : ''}` : ''}
                  </Text>
                  <Text style={{ fontSize: 10 * k, fontWeight: '700', color: theme.textMuted }} numberOfLines={1}>
                    {lang === 'ta' ? rasi.ta.slice(0, 4) : rasi.code}
                  </Text>
                </View>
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
  hideExpand,
  detailSheet = true,
}: Props) {
  const { lang, theme, t, chart } = useVinnoli();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [internalSel, setInternalSel] = useState<GrahaId | null>(null);
  const [open, setOpen] = useState(false);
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
  const present = (Object.keys(positions) as GrahaId[]).filter((id) => GRAHAS[id]);

  // Adaptive sizing: text grows with the rendered chart width (≈ 1.0 at 300 px).
  const cardInner = cw > 0 ? cw : width - 32 - 20;
  const modalInner = width - 26;
  const kFor = (w: number) => clamp(w / 300, 0.95, 1.8);

  const body = (inner: number) => (
    <ChartBody
      k={kFor(inner)}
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
  );

  const banner =
    !detailSheet && selectedPlacement ? (
      <View style={[styles.drishtiBanner, { backgroundColor: theme.accentBlueSoft }]}>
        <Text style={[styles.drishtiText, { color: theme.accentBlue }]}>
          {lang === 'ta' ? selectedPlacement.ta : selectedPlacement.en} {t('பார்வை → வீடுகள்:', 'Drishti → Houses')}{' '}
          {selectedPlacement.drishtiHouses.join(', ')}
        </Text>
      </View>
    ) : null;

  const sheet = detailSheet ? (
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
  ) : null;

  return (
    <>
      <GlowFrame accent={theme.accentBlue} replayKey={`${title}|${styleMode}`}>
        <Pressable
          onPress={() => setSelectedGraha(null)}
          onLayout={(e: LayoutChangeEvent) => setCw(Math.round(e.nativeEvent.layout.width - 20))}
          style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
        >
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {!hideExpand ? (
              <Pressable
                onPress={() => setOpen(true)}
                hitSlop={8}
                style={[styles.expandBtn, { backgroundColor: theme.accentBlueSoft }]}
                accessibilityRole="button"
                accessibilityLabel={t('பெரிதாகப் பார்', 'View large')}
              >
                <Maximize2 size={15} color={theme.accentBlue} />
                <Text style={{ color: theme.accentBlue, fontSize: 12.5, fontWeight: '800' }}>{t('பெரிதாக', 'Large')}</Text>
              </Pressable>
            ) : null}
          </View>

          {body(cardInner)}
          {banner}
          {placements ? (
            <Text style={[styles.hintLine, { color: theme.textMuted }]}>
              {t('கிரகத்தைத் தொட்டால் விவரம் & பார்வை தெரியும்', 'Tap a planet for details & its aspects')}
            </Text>
          ) : null}
        </Pressable>
      </GlowFrame>
      {!open ? sheet : null}

      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={[styles.modal, { backgroundColor: theme.bgCanvas, paddingTop: insets.top + 8 }]}>
          <View style={styles.modalHead}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text> : null}
            </View>
            <Pressable
              onPress={() => setOpen(false)}
              style={[styles.closeBtn, { backgroundColor: theme.bgSubtle }]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('மூடு', 'Close')}
            >
              <X size={22} color={theme.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 28, gap: 14 }} showsVerticalScrollIndicator={false}>
            {open ? (
              <GlowFrame accent={theme.accentBlue} replayKey={`modal|${title}|${styleMode}`} radius={16}>
                <Pressable onPress={() => setSelectedGraha(null)} style={{ width: modalInner }}>
                  {body(modalInner)}
                </Pressable>
              </GlowFrame>
            ) : null}
            {banner}

            {placements || present.length ? (
              <View style={styles.legend}>
                {present.map((id) => {
                  const g = GRAHAS[id];
                  const pl = placementMap.get(id);
                  const sel = selectedGraha === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => pick(id)}
                      style={[
                        styles.legendChip,
                        { backgroundColor: sel ? g.color + '26' : theme.bgSurface, borderColor: sel ? g.color : theme.border },
                      ]}
                    >
                      <View style={[styles.legendDot, { backgroundColor: g.color }]} />
                      <Text style={{ color: theme.textPrimary, fontSize: 14.5, fontWeight: '800' }}>
                        {lang === 'ta' ? g.taShort : id}
                      </Text>
                      <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                        {lang === 'ta' ? g.ta : g.en}
                        {pl && placements ? ` · ${pl.house}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <Text style={[styles.legendNote, { color: theme.textMuted }]}>
              {t(
                'மூலையில் உள்ள எண் = பாவம்; ↑ உச்சம், ↓ நீசம், ℞ = வக்ரம்; கிரகத்தைத் தொட்டால் விவரம் தெரியும்.',
                'Corner number = house. ↑ exalted, ↓ debilitated, ℞ retrograde. Tap a planet for details.'
              )}
            </Text>
          </ScrollView>
          {open ? sheet : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10, paddingHorizontal: 4, paddingTop: 2 },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  expandBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 8 },
  gridBox: { borderWidth: 1.5, borderRadius: 14, overflow: 'hidden', aspectRatio: 1, position: 'relative' },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, borderWidth: 0.75, padding: 4, justifyContent: 'space-between', position: 'relative' },
  centerBox: { position: 'absolute', left: '25%', top: 0, width: '50%', height: '200%', borderWidth: 0.75, justifyContent: 'center', alignItems: 'center', padding: 8, zIndex: 2 },
  lagnaCorner: { position: 'absolute', top: 0, left: 0, width: 0, height: 0, borderRightColor: 'transparent' },
  lagnaTag: { position: 'absolute', top: 1, left: 3, fontWeight: '800', zIndex: 3 },
  grahaWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, flexShrink: 1 },
  cellFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  hintLine: { fontSize: 12.5, fontWeight: '600', textAlign: 'center', marginTop: 10 },
  grahaBtn: { paddingHorizontal: 4, paddingVertical: 1, borderRadius: 8, borderWidth: 1 },
  northWrap: { borderWidth: 1, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  northTapLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  drishtiBanner: { marginTop: 10, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  drishtiText: { fontSize: 13, fontWeight: '700' },
  modal: { flex: 1 },
  modalHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  closeBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legendChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendNote: { fontSize: 12.5, lineHeight: 18, textAlign: 'center' },
});
