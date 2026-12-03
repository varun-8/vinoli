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

export interface ThemePalette {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accentBlue: string;
  accentBlueSoft: string;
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
}

// Apple iOS Light Mode
export const LIGHT_THEME: ThemePalette = {
  bgCanvas: '#F2F2F7',
  bgSurface: '#FFFFFF',
  bgSubtle: '#E5E5EA',
  border: '#D1D1D6',
  textPrimary: '#000000',
  textMuted: '#6C6C70',
  accentBlue: '#007AFF',
  accentBlueSoft: '#E5F1FF',
  green: '#248A3D',
  greenSoft: '#E4F7E8',
  amber: '#C97A00',
  amberSoft: '#FFF4E0',
  rose: '#D70015',
  roseSoft: '#FFE8EA',
  indigo: '#5856D6',
  gradientPrimary: ['#007AFF', '#5856D6'],
  gradientCard: ['#FFFFFF', '#F9F9FB'],
  gradientSuccess: ['#28CD41', '#00B386'],
};

// Apple iOS True-Black OLED Dark Mode
export const DARK_THEME: ThemePalette = {
  bgCanvas: '#000000',
  bgSurface: '#1C1C1E',
  bgSubtle: '#2C2C2E',
  border: '#38383A',
  textPrimary: '#FFFFFF',
  textMuted: '#8E8E93',
  accentBlue: '#0A84FF',
  accentBlueSoft: '#0A2540',
  green: '#30D158',
  greenSoft: '#0D2E18',
  amber: '#FF9F0A',
  amberSoft: '#332100',
  rose: '#FF453A',
  roseSoft: '#3B0D0B',
  indigo: '#5E5CE6',
  gradientPrimary: ['#0A84FF', '#5E5CE6'],
  gradientCard: ['#1C1C1E', '#141416'],
  gradientSuccess: ['#30D158', '#00C7BE'],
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
