import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/** Decorative, small geometric sky marks shared by the finder and matching screens. */
export function FeatureSkyArt({ kind, compact = false }: { kind: 'pair' | 'finder'; compact?: boolean }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.art, compact && styles.compact]}>
      <Svg width={128} height={110} viewBox="0 0 128 110">
        <Ellipse cx={65} cy={55} rx={51} ry={23} fill="none" stroke="#FFE6AA" strokeOpacity={0.44} strokeWidth={1.1} transform="rotate(-28 65 55)" />
        <Circle cx={65} cy={55} r={39} stroke="#FFE6AA" strokeOpacity={0.33} strokeDasharray="2 5" fill="none" />
        {kind === 'pair' ? (
          <>
            <Circle cx={52} cy={54} r={27} fill="#FFA5C5" fillOpacity={0.14} stroke="#FFC2D4" strokeWidth={1.35} />
            <Circle cx={76} cy={54} r={27} fill="#F3CB83" fillOpacity={0.12} stroke="#FBE3AA" strokeWidth={1.35} />
          </>
        ) : (
          <>
            <Circle cx={65} cy={55} r={30} fill="#F4D28D" fillOpacity={0.13} stroke="#FBE3AA" strokeWidth={1.35} />
            <Circle cx={65} cy={55} r={22} fill="none" stroke="#FBE3AA" strokeOpacity={0.7} />
            <Path d="M65 27V34 M65 76V83 M37 55H44 M86 55H93" stroke="#FBE3AA" strokeOpacity={0.8} strokeLinecap="round" />
          </>
        )}
        <Path d="M65 43l3.4 8.6L77 55l-8.6 3.4L65 67l-3.4-8.6L53 55l8.6-3.4z M23 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M106 74l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFF0C4" />
        <Circle cx={87} cy={16} r={2} fill="#FFF0C4" />
        <Circle cx={36} cy={91} r={2} fill="#FFF0C4" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { position: 'absolute', right: 8, top: 12, opacity: 0.9 },
  compact: { right: -24, opacity: 0.42 },
});
