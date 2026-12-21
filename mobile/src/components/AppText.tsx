import React from 'react';
import {
  StyleSheet,
  PixelRatio,
  Platform,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { areCustomFontsReady } from '../services/resources';

/**
 * Global type scale: slightly smaller than the raw sizes, but only at the default OS text size.
 * If the user enlarged text in system settings we stop shrinking so their choice is honoured
 * (Text still applies the OS font scale itself, capped by MAX_MULTIPLIER to protect layouts).
 */
const SCALE = PixelRatio.getFontScale() > 1.05 ? 1 : 0.92;
const MAX_MULTIPLIER = 1.5;
/** Smallest rendered size: Tamil glyphs get hard to read below this. */
const MIN_SIZE = 10.5;

const FAMILY = {
  regular: 'HindMadurai_400Regular',
  medium: 'HindMadurai_500Medium',
  semi: 'HindMadurai_600SemiBold',
  bold: 'HindMadurai_700Bold',
};

/** Hind Madurai ships separate files per weight, so map fontWeight → family and scale sizes. */
export function themedTextStyle(style: TextProps['style']): TextStyle {
  const flat = (StyleSheet.flatten(style) || {}) as TextStyle;
  const w = String(flat.fontWeight ?? '400');
  const web = Platform.OS === 'web';
  const customReady = web || areCustomFontsReady();
  const fontFamily =
    flat.fontFamily ??
    (customReady
      ? w === '700' || w === 'bold' || w === '800' || w === '900'
        ? FAMILY.bold
        : w === '600'
          ? FAMILY.semi
          : w === '500'
            ? FAMILY.medium
            : FAMILY.regular
      : undefined);
  const out: { -readonly [K in keyof TextStyle]: TextStyle[K] } = {
    ...flat,
    ...(fontFamily ? {
      fontFamily: web && !flat.fontFamily ? `${fontFamily}, 'Noto Sans Tamil', 'Nirmala UI', sans-serif` : fontFamily,
      fontWeight: 'normal' as const,
    } : {}),
  };
  if (typeof flat.fontSize === 'number') out.fontSize = Math.max(MIN_SIZE, Math.round(flat.fontSize * SCALE * 2) / 2);
  if (typeof flat.lineHeight === 'number') out.lineHeight = Math.round(flat.lineHeight * SCALE * 2) / 2;
  if (flat.fontSize === undefined) out.fontSize = Math.round(14 * SCALE * 2) / 2;
  // Raising a tiny size must not leave a line height too short for Tamil glyphs (they would clip).
  if (typeof out.lineHeight === 'number' && typeof out.fontSize === 'number' && out.lineHeight < out.fontSize * 1.2) out.lineHeight = Math.ceil(out.fontSize * 1.25);
  return out;
}

export function Text(props: TextProps) {
  return <RNText maxFontSizeMultiplier={MAX_MULTIPLIER} {...props} style={themedTextStyle(props.style)} />;
}

export function TextInput(props: TextInputProps) {
  return <RNTextInput maxFontSizeMultiplier={MAX_MULTIPLIER} {...props} style={themedTextStyle(props.style)} />;
}
