import { useFonts } from 'expo-font';
import {
  HindMadurai_400Regular,
  HindMadurai_500Medium,
  HindMadurai_600SemiBold,
  HindMadurai_700Bold,
} from '@expo-google-fonts/hind-madurai';

const typefaces = {
  HindMadurai_400Regular,
  HindMadurai_500Medium,
  HindMadurai_600SemiBold,
  HindMadurai_700Bold,
};

/** Same-origin fonts on web, where the native file-system resource flow is unavailable. */
export function useWebTypefaces() {
  useFonts(typefaces);
}
