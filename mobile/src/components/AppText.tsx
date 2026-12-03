import React from 'react';
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';

/** Global type scale: everything is slightly smaller than the raw sizes written in styles. */
const SCALE = 0.92;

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
  const fontFamily =
    flat.fontFamily ??
    (w === '700' || w === 'bold' || w === '800' || w === '900'
      ? FAMILY.bold
      : w === '600'
        ? FAMILY.semi
        : w === '500'
          ? FAMILY.medium
          : FAMILY.regular);
  const out: { -readonly [K in keyof TextStyle]: TextStyle[K] } = { ...flat, fontFamily, fontWeight: 'normal' };
  if (typeof flat.fontSize === 'number') out.fontSize = Math.round(flat.fontSize * SCALE * 2) / 2;
  if (typeof flat.lineHeight === 'number') out.lineHeight = Math.round(flat.lineHeight * SCALE * 2) / 2;
  if (flat.fontSize === undefined) out.fontSize = Math.round(14 * SCALE * 2) / 2;
  return out;
}

export function Text(props: TextProps) {
  return <RNText {...props} style={themedTextStyle(props.style)} />;
}

export function TextInput(props: TextInputProps) {
  return <RNTextInput {...props} style={themedTextStyle(props.style)} />;
}
