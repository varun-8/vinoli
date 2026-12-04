import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useVinnoli } from '../../context/AppContext';

function Inline({ text, color, bold }: { text: string; color: string; bold: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={{ fontWeight: '800', color: bold }}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          <Text key={i} style={{ color }}>
            {p.replace(/`/g, '')}
          </Text>
        )
      )}
    </>
  );
}

/** Small renderer for the markdown an AI usually returns: headings, bullets, numbered lists, bold, rules. */
export function Markdown({ text }: { text: string }) {
  const { theme } = useVinnoli();
  const lines = text.replace(/\r/g, '').split('\n');
  return (
    <View style={{ gap: 8 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return null;
        const h = /^(#{1,4})\s+(.*)$/.exec(line);
        if (h) {
          const big = h[1].length <= 2;
          return (
            <Text key={i} style={[big ? styles.h1 : styles.h2, { color: theme.textPrimary, marginTop: i === 0 ? 0 : 8 }]}>
              {h[2].replace(/\*\*/g, '')}
            </Text>
          );
        }
        if (/^\s*([-*_])\1{2,}\s*$/.test(line)) return <View key={i} style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginVertical: 4 }} />;
        const b = /^(\s*)[-*•]\s+(.*)$/.exec(line);
        if (b) {
          return (
            <View key={i} style={[styles.row, { paddingLeft: Math.min(b[1].length, 6) * 3 }]}>
              <Text style={[styles.mark, { color: theme.textMuted }]}>•</Text>
              <Text style={[styles.body, { flex: 1 }]}>
                <Inline text={b[2]} color={theme.textPrimary} bold={theme.textPrimary} />
              </Text>
            </View>
          );
        }
        const n = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line);
        if (n) {
          return (
            <View key={i} style={styles.row}>
              <Text style={[styles.mark, { color: theme.accentBlue, fontWeight: '800', minWidth: 18 }]}>{n[2]}.</Text>
              <Text style={[styles.body, { flex: 1 }]}>
                <Inline text={n[3]} color={theme.textPrimary} bold={theme.textPrimary} />
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} style={styles.body}>
            <Inline text={line} color={theme.textPrimary} bold={theme.textPrimary} />
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3, lineHeight: 25 },
  h2: { fontSize: 15.5, fontWeight: '800', lineHeight: 22 },
  body: { fontSize: 15, lineHeight: 23 },
  row: { flexDirection: 'row', gap: 8 },
  mark: { fontSize: 15, lineHeight: 23 },
});
