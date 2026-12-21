import { useFonts } from 'expo-font';
// Static Metro asset requires resolve to numeric Asset IDs.
declare const require: (assetPath: string) => number;

// WOFF2 preserves the same Tamil glyphs and weights with a smaller web transfer.
const typefaces = {
  HindMadurai_400Regular: require('../../assets/fonts-web/HindMadurai_400Regular.woff2'),
  HindMadurai_500Medium: require('../../assets/fonts-web/HindMadurai_500Medium.woff2'),
  HindMadurai_600SemiBold: require('../../assets/fonts-web/HindMadurai_600SemiBold.woff2'),
  HindMadurai_700Bold: require('../../assets/fonts-web/HindMadurai_700Bold.woff2'),
};

/** Same-origin fonts on web, where the native file-system resource flow is unavailable. */
export function useWebTypefaces() {
  useFonts(typefaces);
}
