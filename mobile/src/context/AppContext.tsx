import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BirthInput, castBirthChart, FullChartResult } from '../vedic/chart';
import { Lang } from '../vedic/constants';

export type FamilyRelation = 'self' | 'spouse' | 'father' | 'mother' | 'child' | 'other';
export type ViewMode = 'user' | 'astrologer';

export interface SavedProfile extends BirthInput {
  id: string;
  relation: FamilyRelation;
}

export const RELATION_LABELS: Record<FamilyRelation, { ta: string; en: string }> = {
  self: { ta: 'நான் (Self)', en: 'Self' },
  spouse: { ta: 'துணை', en: 'Spouse' },
  father: { ta: 'தந்தை', en: 'Father' },
  mother: { ta: 'தாய்', en: 'Mother' },
  child: { ta: 'குழந்தை', en: 'Child' },
  other: { ta: 'உறவினர்', en: 'Family' },
};

export const DEFAULT_BIRTH_INPUT: SavedProfile = {
  id: 'sample-aditya',
  relation: 'self',
  name: 'ஆதித்யா குருஜி',
  gender: 'male',
  date: '1991-08-14',
  time: '04:50',
  place: 'Madurai, Tamil Nadu, India',
  lat: 9.9252,
  lng: 78.1198,
  timezone: 'Asia/Kolkata',
  ayanamsa: 'lahiri',
};

export interface AppLocation {
  label: string;
  lat: number;
  lng: number;
  timezone: string;
}

export const DEFAULT_LOCATION: AppLocation = {
  label: 'Chennai, Tamil Nadu, India',
  lat: 13.0827,
  lng: 80.2707,
  timezone: 'Asia/Kolkata',
};

export interface ThemePalette {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accentBlue: string; // primary brand accent (kumkum / vermilion)
  accentBlueSoft: string;
  gold: string; // temple-gold secondary accent
  goldSoft: string;
  green: string;
  greenSoft: string;
  amber: string;
  amberSoft: string;
  rose: string;
  roseSoft: string;
  indigo: string;
  gradientPrimary: [string, string];
  gradientCard: [string, string];
  gradientSuccess: [string, string];
  gradientHero: [string, string, string];
}

// Light: clean cool-white canvas with a vivid indigo-violet primary and saffron-gold accent
export const LIGHT_THEME: ThemePalette = {
  bgCanvas: '#F6F8FC',
  bgSurface: '#FFFFFF',
  bgSubtle: '#EDF1F8',
  border: '#E1E6F0',
  textPrimary: '#14172B',
  textMuted: '#6A7090',
  accentBlue: '#4A9BEA', // primary brand accent (light sky blue)
  accentBlueSoft: '#E6F2FD',
  gold: '#D98E0B', // saffron-gold secondary accent
  goldSoft: '#FDF1D6',
  green: '#16A36B',
  greenSoft: '#DCF4EA',
  amber: '#D98200',
  amberSoft: '#FDEFD2',
  rose: '#E23D4B',
  roseSoft: '#FDE4E7',
  indigo: '#7BA6F2',
  gradientPrimary: ['#6FB7F8', '#4A9BEA'],
  gradientCard: ['#FFFFFF', '#F7F8FD'],
  gradientSuccess: ['#2EBE86', '#1A9A87'],
  gradientHero: ['#79BDF9', '#58A5F0', '#4A90E0'],
};

// Dark: deep midnight blue with luminous violet and warm gold
export const DARK_THEME: ThemePalette = {
  bgCanvas: '#0E1118',
  bgSurface: '#171B26',
  bgSubtle: '#212734',
  border: '#2D3344',
  textPrimary: '#F3F4FB',
  textMuted: '#9A9FBD',
  accentBlue: '#6DB4FA',
  accentBlueSoft: '#1D2F46',
  gold: '#FFC35E',
  goldSoft: '#3A2E14',
  green: '#3DD598',
  greenSoft: '#12302A',
  amber: '#FFB020',
  amberSoft: '#3A2A0B',
  rose: '#FF6B7A',
  roseSoft: '#3D1520',
  indigo: '#8DBBF7',
  gradientPrimary: ['#5FAAF5', '#4A8FDD'],
  gradientCard: ['#171B26', '#121620'],
  gradientSuccess: ['#3DD598', '#2BA6A0'],
  gradientHero: ['#5AA3EB', '#4A8DD8', '#3D78BF'],
};

interface AppContextValue {
  ready: boolean;
  onboarded: boolean;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  dark: boolean;
  toggleDark: () => void;
  theme: ThemePalette;
  t: (ta: string, en: string) => string;
  activeInput: SavedProfile;
  chart: FullChartResult;
  selectProfile: (profile: SavedProfile) => void;
  addFamilyProfile: (input: BirthInput, relation: FamilyRelation, markOnboarded?: boolean) => void;
  deleteProfile: (id: string) => void;
  skipOnboarding: () => void;
  savedProfiles: SavedProfile[];
  /** Current location used for panchangam / calendar / muhurtham (not the birth place). */
  location: AppLocation;
  setLocation: (l: AppLocation) => void;
  /** True once a location has been saved (first launch asks once; later launches skip). */
  locationConfirmed: boolean;
  confirmLocation: (l?: AppLocation) => void;
  locationPickerOpen: boolean;
  openLocationPicker: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [viewMode, setViewModeState] = useState<ViewMode>('user');
  const [lang, setLangState] = useState<Lang>('ta');
  const [dark, setDark] = useState(true);
  const [activeInput, setActiveInput] = useState<SavedProfile>(DEFAULT_BIRTH_INPUT);
  const [chart, setChart] = useState<FullChartResult>(() => castBirthChart(DEFAULT_BIRTH_INPUT));
  const [location, setLocationState] = useState<AppLocation>(DEFAULT_LOCATION);
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([DEFAULT_BIRTH_INPUT]);

  useEffect(() => {
    (async () => {
      try {
        const ob = await AsyncStorage.getItem('vinnoli_onboarded');
        if (ob === '1') setOnboarded(true);
        const vm = await AsyncStorage.getItem('vinnoli_view_mode');
        if (vm === 'user' || vm === 'astrologer') setViewModeState(vm);
        const l = await AsyncStorage.getItem('vinnoli_lang');
        if (l === 'ta' || l === 'en') setLangState(l);
        const d = await AsyncStorage.getItem('vinnoli_dark');
        if (d === '0') setDark(false);
        const p = await AsyncStorage.getItem('vinnoli_active_profile');
        if (p) {
          const parsed = JSON.parse(p) as SavedProfile;
          setActiveInput(parsed);
          setChart(castBirthChart(parsed));
        }
        const loc = await AsyncStorage.getItem('vinnoli_location');
        if (loc) {
          const parsed = JSON.parse(loc) as AppLocation;
          if (parsed && typeof parsed.lat === 'number') {
            setLocationState(parsed);
            setLocationConfirmed(true); // already saved once: do not prompt again
          }
        }
        const list = await AsyncStorage.getItem('vinnoli_profiles');
        if (list) setSavedProfiles(JSON.parse(list));
      } catch {
        // Ignore storage errors
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const setViewMode = (m: ViewMode) => {
    setViewModeState(m);
    AsyncStorage.setItem('vinnoli_view_mode', m).catch(() => {});
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem('vinnoli_lang', l).catch(() => {});
  };

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem('vinnoli_dark', next ? '1' : '0').catch(() => {});
      return next;
    });
  };

  const setLocation = (l: AppLocation) => {
    setLocationState(l);
    AsyncStorage.setItem('vinnoli_location', JSON.stringify(l)).catch(() => {});
  };

  const confirmLocation = (l?: AppLocation) => {
    setLocation(l ?? location); // always persist, so the prompt only appears on first launch
    setLocationConfirmed(true);
    setLocationPickerOpen(false);
  };

  const openLocationPicker = () => setLocationPickerOpen(true);

  const selectProfile = (profile: SavedProfile) => {
    setActiveInput(profile);
    setChart(castBirthChart(profile));
    AsyncStorage.setItem('vinnoli_active_profile', JSON.stringify(profile)).catch(() => {});
  };

  const addFamilyProfile = (input: BirthInput, relation: FamilyRelation, markOnboarded = false) => {
    const newProf: SavedProfile = {
      ...input,
      id: `${relation}-${Date.now()}`,
      relation,
    };
    setActiveInput(newProf);
    setChart(castBirthChart(newProf));
    AsyncStorage.setItem('vinnoli_active_profile', JSON.stringify(newProf)).catch(() => {});

    setSavedProfiles((prev) => {
      const cleaned = prev.filter((x) => x.id !== 'sample-aditya');
      const next = [newProf, ...cleaned].slice(0, 20);
      AsyncStorage.setItem('vinnoli_profiles', JSON.stringify(next)).catch(() => {});
      return next;
    });

    if (markOnboarded) {
      setOnboarded(true);
      AsyncStorage.setItem('vinnoli_onboarded', '1').catch(() => {});
    }
  };

  const deleteProfile = (id: string) => {
    setSavedProfiles((prev) => {
      const next = prev.filter((x) => x.id !== id);
      const finalList = next.length > 0 ? next : [DEFAULT_BIRTH_INPUT];
      AsyncStorage.setItem('vinnoli_profiles', JSON.stringify(finalList)).catch(() => {});
      if (activeInput.id === id) {
        selectProfile(finalList[0]);
      }
      return finalList;
    });
  };

  const skipOnboarding = () => {
    setOnboarded(true);
    AsyncStorage.setItem('vinnoli_onboarded', '1').catch(() => {});
  };

  const theme = dark ? DARK_THEME : LIGHT_THEME;
  const t = (ta: string, en: string) => (lang === 'ta' ? ta : en);

  return (
    <AppContext.Provider
      value={{
        ready,
        onboarded,
        viewMode,
        setViewMode,
        lang,
        setLang,
        dark,
        toggleDark,
        theme,
        t,
        activeInput,
        chart,
        selectProfile,
        addFamilyProfile,
        deleteProfile,
        skipOnboarding,
        savedProfiles,
        location,
        setLocation,
        locationConfirmed,
        confirmLocation,
        locationPickerOpen,
        openLocationPicker,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useVinnoli() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useVinnoli must be used inside AppProvider');
  return ctx;
}
