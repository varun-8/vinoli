import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoliAppearance } from '../../context/AppContext';

type Theme = ReturnType<typeof useVinnoliAppearance>['theme'];

function Inline({ text, color, mute }: { text: string; color: string; mute?: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ fontWeight: '800', color }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          <Text key={i} style={{ color, opacity: mute ? 0.85 : 1 }}>
            {p.replace(/`/g, '').replace(/\*(?!\*)/g, '')}
          </Text>
        )
      )}
    </>
  );
}

const VERDICT = /^\W*\**\s*(verdict|outlook|overall|முடிவு|தீர்ப்பு)\b/i;
const BASIS = /^\W*\**\s*(basis|ஆதாரம்)\b/i;

/** Renders the markdown an AI returns (headings, bullets, numbers, bold, tables, verdict + basis lines) on the app theme. */
export const Markdown = React.memo(function Markdown({ text }: { text: string }) {
  const { theme } = useVinnoliAppearance();
  const lines = text.replace(/\r/g, '').split('\n');
  const out: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    if (!line.trim()) continue;

    if (line.includes('|') && /^\s*\|?.+\|.+/.test(line)) {
      const rows: string[][] = [];
      let j = i;
      while (j < lines.length && lines[j].includes('|')) {
        if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[j])) rows.push(lines[j].split('|').map((c) => c.trim()).filter((_, k, a) => !(k === 0 && a[0] === '') && !(k === a.length - 1 && a[k] === '')));
        j++;
      }
      out.push(<Table key={i} rows={rows} theme={theme} />);
      i = j - 1;
      continue;
    }

    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      out.push(
        <View key={i} style={[styles.hRow, { marginTop: out.length ? 10 : 0 }]}>
          <View style={[styles.hBar, { backgroundColor: theme.accentBlue }]} />
          <Text style={[h[1].length <= 2 ? styles.h1 : styles.h2, { color: theme.textPrimary }]}>{h[2].replace(/\*\*/g, '')}</Text>
        </View>
      );
      continue;
    }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      out.push(<View key={i} style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginVertical: 4 }} />);
      continue;
    }
    if (VERDICT.test(line)) {
      out.push(
        <View key={i} style={[styles.callout, { backgroundColor: theme.accentBlueSoft, borderLeftColor: theme.accentBlue }]}>
          <Text style={styles.body}>
            <Inline text={line.replace(/^\W*(?=\w|[^\x00-\x7F])/, '')} color={theme.textPrimary} />
          </Text>
        </View>
      );
      continue;
    }
    if (BASIS.test(line)) {
      out.push(
        <Text key={i} style={[styles.basis, { color: theme.textMuted }]}>
          <Inline text={line.replace(/\*\*/g, '')} color={theme.textMuted} />
        </Text>
      );
      continue;
    }
    const b = /^(\s*)[-*•]\s+(.*)$/.exec(line);
    if (b) {
      out.push(
        <View key={i} style={[styles.row, { paddingLeft: Math.min(b[1].length, 6) * 3 }]}>
          <View style={[styles.dot, { backgroundColor: theme.textMuted }]} />
          <Text style={[styles.body, { flex: 1 }]}>
            <Inline text={b[2]} color={theme.textPrimary} />
          </Text>
        </View>
      );
      continue;
    }
    const n = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line);
    if (n) {
      out.push(
        <View key={i} style={styles.row}>
          <View style={[styles.num, { backgroundColor: theme.bgSubtle }]}>
            <Text style={{ color: theme.accentBlue, fontSize: 11.5, fontWeight: '800' }}>{n[2]}</Text>
          </View>
          <Text style={[styles.body, { flex: 1 }]}>
            <Inline text={n[3]} color={theme.textPrimary} />
          </Text>
        </View>
      );
      continue;
    }
    out.push(
      <Text key={i} style={styles.body}>
        <Inline text={line} color={theme.textPrimary} />
      </Text>
    );
  }
  return <View style={{ gap: 7 }}>{out}</View>;
});

function Table({ rows, theme }: { rows: string[][]; theme: Theme }) {
  return (
    <View style={[styles.table, { borderColor: theme.border }]}>
      {rows.map((cells, r) => (
        <View key={r} style={[styles.tr, { backgroundColor: r === 0 ? theme.bgSubtle : 'transparent', borderTopColor: theme.border, borderTopWidth: r ? StyleSheet.hairlineWidth : 0 }]}>
          {cells.map((c, k) => (
            <Text key={k} style={[styles.td, { color: theme.textPrimary, fontWeight: r === 0 ? '800' : '500', flex: k === 0 ? 1.2 : 1 }]}>
              {c.replace(/\*\*/g, '')}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hBar: { width: 3, height: 16, borderRadius: 2 },
  h1: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3, lineHeight: 24, flex: 1 },
  h2: { fontSize: 15.5, fontWeight: '800', lineHeight: 22, flex: 1 },
  body: { fontSize: 14.5, lineHeight: 21 },
  basis: { fontSize: 12.5, lineHeight: 18, fontStyle: 'italic' },
  callout: { borderLeftWidth: 3, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 10 },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, overflow: 'hidden' },
  tr: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingVertical: 8 },
  td: { fontSize: 13, lineHeight: 18 },
});
