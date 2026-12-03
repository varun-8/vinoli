import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { GRAHAS, GrahaId, RASIS } from '../vedic/constants';
import { GrahaPlacement } from '../vedic/strengths';
import { useVinnoli } from '../context/AppContext';

interface Props {
  title: string;
  subtitle?: string;
  centerTitle?: string;
  centerSub?: string;
  lagnaSign: number;
  positions: Record<string, number>;
  placements?: GrahaPlacement[];
  styleMode?: 'south' | 'north';
  /** Optional controlled selection (used by the interactive canvas). */
  selected?: GrahaId | null;
  onSelect?: (id: GrahaId | null) => void;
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

export function MobileVedicChart({
  title,
  subtitle,
  centerTitle,
  centerSub,
  lagnaSign,
  positions,
  placements,
  styleMode = 'south',
  selected,
  onSelect,
}: Props) {
  const { lang, theme, t } = useVinnoli();
  const [internalSel, setInternalSel] = useState<GrahaId | null>(null);
  const selectedGraha = selected !== undefined ? selected : internalSel;
  const setSelectedGraha = (next: GrahaId | null | ((prev: GrahaId | null) => GrahaId | null)) => {
    const value = typeof next === 'function' ? next(selectedGraha) : next;
    if (onSelect) onSelect(value);
    if (selected === undefined) setInternalSel(value);
  };

  const placementMap = new Map<string, GrahaPlacement>();
  placements?.forEach((p) => placementMap.set(p.id, p));

  const selectedPlacement = selectedGraha ? placementMap.get(selectedGraha) : undefined;
  const aspectedHouses = new Set<number>(selectedPlacement?.drishtiHouses || []);

  const bySign: Record<number, GrahaId[]> = {};
  for (let i = 0; i < 12; i++) bySign[i] = [];
  for (const [id, sign] of Object.entries(positions)) {
    if (bySign[sign]) bySign[sign].push(id as GrahaId);
  }

  return (
    <Pressable
      onPress={() => setSelectedGraha(null)}
      style={[styles.card, { backgroundColor: theme.bgSurface, borderColor: theme.border }]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.textMuted }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text> : null}
      </View>

      {styleMode === 'south' ? (
        <View style={[styles.gridBox, { borderColor: theme.border }]}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={styles.row}>
              {[0, 1, 2, 3].map((col) => {
                // Center 2x2 merged area
                if ((row === 1 || row === 2) && (col === 1 || col === 2)) {
                  if (row === 1 && col === 1) {
                    return (
                      <View
                        key="center"
                        style={[
                          styles.centerBox,
                          { backgroundColor: theme.bgSubtle, borderColor: theme.border },
                        ]}
                      >
                        {centerTitle ? (
                          <Text numberOfLines={1} style={[styles.centerTitle, { color: theme.textPrimary }]}>
                            {centerTitle}
                          </Text>
                        ) : null}
                        {centerSub ? (
                          <Text numberOfLines={2} style={[styles.centerSub, { color: theme.textMuted }]}>
                            {centerSub}
                          </Text>
                        ) : null}
                      </View>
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

                return (
                  <View
                    key={cell.sign}
                    style={[
                      styles.cell,
                      {
                        borderColor: theme.border,
                        backgroundColor: isAspected
                          ? theme.accentBlueSoft
                          : isLagna
                            ? theme.accentBlueSoft + '77'
                            : theme.bgSurface,
                      },
                    ]}
                  >
                    {isLagna ? (
                      <View style={[styles.lagnaCorner, { borderTopColor: theme.accentBlue }]} />
                    ) : null}
                    <Text style={[styles.houseNum, { color: theme.textMuted }]}>{house}</Text>
                    <View style={styles.grahaWrap}>
                      {grahas.map((gid) => {
                        const g = GRAHAS[gid];
                        const pl = placementMap.get(gid);
                        const deg = pl ? String(Math.floor(pl.degInSign)).padStart(2, '0') : '';
                        return (
                          <Pressable
                            key={gid}
                            onPress={(e) => {
                              e.stopPropagation();
                              if (gid !== 'La') setSelectedGraha((prev) => (prev === gid ? null : gid));
                            }}
                            style={styles.grahaBtn}
                          >
                            <Text style={[styles.grahaText, { color: g.color }]}>
                              {lang === 'ta' ? g.taShort : gid}
                              {deg ? <Text style={[styles.degText, { color: theme.textMuted }]}>{deg}</Text> : null}
                              {pl?.retrograde && gid !== 'Ra' && gid !== 'Ke' ? '℞' : ''}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <Text style={[styles.rasiCode, { color: theme.textMuted }]}>
                      {lang === 'ta' ? rasi.ta.slice(0, 4) : rasi.code}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.northWrap, { borderColor: theme.border }]}>
          <Svg viewBox="0 0 320 320" width="100%" height={300}>
            <Rect x="2" y="2" width="316" height="316" fill="none" stroke={theme.border} strokeWidth="1.5" />
            <Line x1="2" y1="2" x2="318" y2="318" stroke={theme.border} strokeWidth="1.5" />
            <Line x1="318" y1="2" x2="2" y2="318" stroke={theme.border} strokeWidth="1.5" />
            <Polygon points="160,2 318,160 160,318 2,160" fill="none" stroke={theme.border} strokeWidth="1.5" />
            {Array.from({ length: 12 }, (_, idx) => {
              const house = idx + 1;
              const sign = (lagnaSign + idx) % 12;
              const c = NORTH_CENTERS[house];
              const grahas = bySign[sign] || [];
              const isAspected = aspectedHouses.has(house);
              return (
                <React.Fragment key={house}>
                  {isAspected ? (
                    <Circle cx={c.x} cy={c.y} r="22" fill={theme.accentBlue} fillOpacity={0.14} />
                  ) : null}
                  <SvgText x={c.x} y={c.y - 12} textAnchor="middle" fill={theme.textMuted} fontSize="10">
                    {sign + 1}
                  </SvgText>
                  <SvgText x={c.x} y={c.y + 4} textAnchor="middle" fill={theme.textPrimary} fontSize="11" fontWeight="700">
                    {grahas.map((g) => (lang === 'ta' ? GRAHAS[g].taShort : g)).join(' ')}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      )}

      {selectedPlacement ? (
        <View style={[styles.drishtiBanner, { backgroundColor: theme.accentBlueSoft }]}>
          <Text style={[styles.drishtiText, { color: theme.accentBlue }]}>
            {lang === 'ta' ? selectedPlacement.ta : selectedPlacement.en}{' '}
            {t('பார்வை → வீடுகள்:', 'Drishti → Houses')}{' '}
            {selectedPlacement.drishtiHouses.join(', ')}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 0.5,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '600',
  },
  gridBox: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    aspectRatio: 1,
    position: 'relative',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    borderWidth: 0.5,
    padding: 5,
    justifyContent: 'space-between',
    position: 'relative',
  },
  centerBox: {
    position: 'absolute',
    left: '25%',
    top: 0,
    width: '50%',
    height: '200%',
    borderWidth: 0.5,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    zIndex: 2,
  },
  centerTitle: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  centerSub: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 3,
  },
  lagnaCorner: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    borderTopWidth: 12,
    borderRightWidth: 12,
    borderRightColor: 'transparent',
  },
  houseNum: {
    fontSize: 9,
    textAlign: 'right',
    fontWeight: '600',
  },
  grahaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  grahaBtn: {
    paddingHorizontal: 1,
  },
  grahaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  degText: {
    fontSize: 9,
    fontWeight: '400',
  },
  rasiCode: {
    fontSize: 8,
    textAlign: 'right',
    fontWeight: '600',
  },
  northWrap: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drishtiBanner: {
    marginTop: 10,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  drishtiText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
