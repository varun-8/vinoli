import { setSkyDark } from '../components/jathagam/SkyCardBackground';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BirthInput, castBirthChart, FullChartResult } from '../vedic/chart';
import { AyanamsaType, Lang } from '../vedic/constants';
import { AYANAMSA_OPTIONS, DEFAULT_AYANAMSA } from '../services/ayanamsa';

export type FamilyRelation = 'self' | 'spouse' | 'father' | 'mother' | 'child' | 'other';
export type ViewMode = 'user' | 'astrologer';

export interface SavedProfile extends BirthInput {
  id: string;
  relation: FamilyRelation;
  favourite?: boolean;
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
  accentBlue: string; // primary brand accent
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
  /** [face, raised edge] per Home tile, tuned for each theme */
  tiles: Record<TileKey, [string, string]>;
  brideTone: [string, string];
  groomTone: [string, string];
  verdictMatch: [string, string];
  verdictCaution: [string, string];
}

export type TileKey = 'blue' | 'orange' | 'purple' | 'green' | 'pink' | 'sky' | 'red' | 'cyan' | 'violet';

// Light: clean cool-white canvas with a vivid indigo-violet primary and saffron-gold accent
export const LIGHT_THEME: ThemePalette = {
  bgCanvas: '#F7F6FC',
  bgSurface: '#FFFFFF',
  bgSubtle: '#EEEDF7',
  border: '#E0DDED',
  textPrimary: '#19172E',
  textMuted: '#545772',
  accentBlue: '#245DAF', // readable on both porcelain and pale blue surfaces
  accentBlueSoft: '#E9ECFA',
  gold: '#8A570C', // saffron-gold secondary accent
  goldSoft: '#FDF1D6',
  green: '#16664E',
  greenSoft: '#DCF4EA',
  amber: '#8A4A08',
  amberSoft: '#FDEFD2',
  rose: '#A72E55',
  roseSoft: '#FDE4E7',
  indigo: '#5250A3',
  gradientPrimary: ['#3864C8', '#4946AB'],
  gradientCard: ['#FFFFFF', '#F7F8FD'],
  gradientSuccess: ['#227358', '#17635E'],
  gradientHero: ['#354982', '#393975', '#3D315F'],
  tiles: {
    blue: ['#1E8CFF', '#1569C4'], orange: ['#FF9A1F', '#C9740F'], purple: ['#B455E0', '#8A33B5'],
    green: ['#2FC25B', '#1F9244'], pink: ['#FF7FC8', '#D9559F'], sky: ['#5B9BF8', '#3F78D0'],
    red: ['#E8613A', '#B5441F'], cyan: ['#1DB1F2', '#1384B8'], violet: ['#8F7CF5', '#6C58D0'],
  },
  brideTone: ['#A74370', '#773252'],
  groomTone: ['#227457', '#245B65'],
  verdictMatch: ['#227358', '#17635E'],
  verdictCaution: ['#8A531C', '#773653'],
};

// Dark: deep midnight blue with luminous violet and warm gold
export const DARK_THEME: ThemePalette = {
  bgCanvas: '#111421',
  bgSurface: '#191C2D',
  bgSubtle: '#24283C',
  border: '#343851',
  textPrimary: '#F3F4FB',
  textMuted: '#A9B1C7',
  accentBlue: '#5AA5F4',
  accentBlueSoft: '#1D2F46',
  gold: '#FFC35E',
  goldSoft: '#3A2E14',
  green: '#3DD598',
  greenSoft: '#12302A',
  amber: '#FFB020',
  amberSoft: '#3A2A0B',
  rose: '#FF6B7A',
  roseSoft: '#3D1520',
  indigo: '#7AA9EE',
  gradientPrimary: ['#3764BD', '#504AB1'],
  gradientCard: ['#171B26', '#121620'],
  gradientSuccess: ['#24765A', '#166762'],
  gradientHero: ['#324575', '#35366C', '#3C2C58'],
  tiles: {
    blue: ['#2F7FD6', '#1F5CA0'], orange: ['#D9822A', '#9C5A14'], purple: ['#9547BD', '#6C2D8C'],
    green: ['#2A9F52', '#1B7038'], pink: ['#D96AA8', '#A44580'], sky: ['#4C86D6', '#335FA0'],
    red: ['#C85430', '#8F3515'], cyan: ['#1E96CC', '#14688F'], violet: ['#7664D4', '#5446A6'],
  },
  brideTone: ['#B8456B', '#7E2848'],
  groomTone: ['#21765D', '#175E5E'],
  verdictMatch: ['#1C7F58', '#0F5F5B'],
  verdictCaution: ['#8C571F', '#713A52'],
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
  /** Calculation method (ayanamsa) used for every Jathagam and match. */
  ayanamsa: AyanamsaType;
  setAyanamsa: (a: AyanamsaType) => void;
  theme: ThemePalette;
  t: (ta: string, en: string) => string;
  activeInput: SavedProfile;
  chart: FullChartResult;
  selectProfile: (profile: SavedProfile) => void;
  addFamilyProfile: (input: BirthInput, relation: FamilyRelation, markOnboarded?: boolean) => void;
  deleteProfile: (id: string) => void;
  setChartFavourite: (id: string, favourite: boolean) => void;
  /** Replace the saved details of an existing chart (keeps its id). */
  updateProfile: (id: string, input: BirthInput, relation: FamilyRelation) => void;
  skipOnboarding: () => void;
  savedProfiles: SavedProfile[];
  lastOpenedChartId: string | null;
  markChartOpened: (id: string) => void;
  /** Current location used for panchangam / calendar / muhurtham (not the birth place). */
  location: AppLocation;
  setLocation: (l: AppLocation) => void;
  /** True once a location has been saved (first launch asks once; later launches skip). */
  locationConfirmed: boolean;
  confirmLocation: (l?: AppLocation) => void;
  locationPickerOpen: boolean;
  openLocationPicker: () => void;
  initError: string | null;
  retryInit: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const AppearanceContext = createContext<(Pick<AppContextValue, 'theme' | 'dark' | 'lang' | 't'> & { reduceMotion: boolean }) | null>(null);

export function useVinnoliAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useVinnoliAppearance must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [viewMode, setViewModeState] = useState<ViewMode>('user');
  const [lang, setLangState] = useState<Lang>('ta');
  const [dark, setDark] = useState(true);
  const [activeInput, setActiveInput] = useState<SavedProfile>(DEFAULT_BIRTH_INPUT);
  const [ayanamsa, setAyanamsaState] = useState<AyanamsaType>(DEFAULT_AYANAMSA);
  // Do not compute the sample chart while preferences and the saved profile are loading.
  // Screens with no chart dependency can mount without triggering this work.
  const getChart = useMemo(() => {
    let chart: FullChartResult | undefined;
    return () => (chart ??= castBirthChart({ ...activeInput, ayanamsa }));
  }, [activeInput, ayanamsa]);
  const [location, setLocationState] = useState<AppLocation>(DEFAULT_LOCATION);
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([DEFAULT_BIRTH_INPUT]);
  const [lastOpenedChartId, setLastOpenedChartId] = useState<string | null>(null);
  const lastOpenedRef = useRef<string | null>(null);
  const markChartOpened = useCallback((id: string) => {
    if (id === 'sample-aditya' || lastOpenedRef.current === id) return;
    lastOpenedRef.current = id;
    setLastOpenedChartId(id);
    void AsyncStorage.setItem('vinnoli_last_opened_chart', id).catch(() => {});
  }, []);

  const [initError, setInitError] = useState<string | null>(null);

  const hydrate = useCallback(async () => {
    setInitError(null);
    try {
      // One native round-trip instead of sequential reads: faster cold start.
      const rows = await AsyncStorage.multiGet([
        'vinnoli_onboarded',
        'vinnoli_view_mode',
        'vinnoli_lang',
        'vinnoli_ayanamsa',
        'vinnoli_dark',
        'vinnoli_active_profile',
        'vinnoli_location',
        'vinnoli_profiles',
        'vinnoli_last_opened_chart',
      ]);
      const v = Object.fromEntries(rows) as Record<string, string | null>;
      lastOpenedRef.current = v.vinnoli_last_opened_chart ?? null;
      setLastOpenedChartId(lastOpenedRef.current);
      if (v.vinnoli_onboarded === '1') setOnboarded(true);
      const vm = v.vinnoli_view_mode;
      if (vm === 'user' || vm === 'astrologer') setViewModeState(vm);
      const l = v.vinnoli_lang;
      if (l === 'ta' || l === 'en') setLangState(l);
      const ay = v.vinnoli_ayanamsa;
      if (AYANAMSA_OPTIONS.some((o) => o.id === ay)) setAyanamsaState(ay as AyanamsaType);
      if (v.vinnoli_dark === '0') {
        setSkyDark(false);
        setDark(false);
      }
      if (v.vinnoli_active_profile) {
        try {
          const parsedProfile = JSON.parse(v.vinnoli_active_profile) as SavedProfile;
          if (parsedProfile && parsedProfile.date) setActiveInput(parsedProfile);
        } catch {
          // Keep default profile if stored JSON is corrupted
        }
      }
      if (v.vinnoli_location) {
        try {
          const parsed = JSON.parse(v.vinnoli_location) as AppLocation;
          if (parsed && typeof parsed.lat === 'number') {
            setLocationState(parsed);
            setLocationConfirmed(true); // already saved once: do not prompt again
          }
        } catch {
          // Keep default location if stored JSON is corrupted
        }
      }
      if (v.vinnoli_profiles) {
        try {
          const parsedList = JSON.parse(v.vinnoli_profiles);
          if (Array.isArray(parsedList) && parsedList.length > 0) setSavedProfiles(parsedList);
        } catch {
          // Keep default list if stored JSON is corrupted
        }
      }
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Failed to load saved data');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const setViewMode = (m: ViewMode) => {
    setViewModeState(m);
    AsyncStorage.setItem('vinnoli_view_mode', m).catch(() => {});
  };

  const setLang = (l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem('vinnoli_lang', l).catch(() => {});
  };

  const setAyanamsa = (a: AyanamsaType) => {
    setAyanamsaState(a);
    AsyncStorage.setItem('vinnoli_ayanamsa', a).catch(() => {});
  };


  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev;
      setSkyDark(next);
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
    AsyncStorage.setItem('vinnoli_active_profile', JSON.stringify(profile)).catch(() => {});
  };

  const addFamilyProfile = (input: BirthInput, relation: FamilyRelation, markOnboarded = false) => {
    const newProf: SavedProfile = {
      ...input,
      id: `${relation}-${Date.now()}`,
      relation,
    };
    setActiveInput(newProf);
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
      // The birth place just entered doubles as the working location, so the app does not ask again.
      if (!locationConfirmed) {
        const loc: AppLocation = { label: input.place, lat: input.lat, lng: input.lng, timezone: input.timezone };
        setLocationState(loc);
        AsyncStorage.setItem('vinnoli_location', JSON.stringify(loc)).catch(() => {});
        setLocationConfirmed(true);
      }
    }
  };

  const updateProfile = (id: string, input: BirthInput, relation: FamilyRelation) => {
    const updated: SavedProfile = { ...input, id, relation, favourite: savedProfiles.find(p => p.id === id)?.favourite };
    setSavedProfiles((prev) => {
      const next = prev.map((x) => (x.id === id ? updated : x));
      AsyncStorage.setItem('vinnoli_profiles', JSON.stringify(next)).catch(() => {});
      return next;
    });
    if (activeInput.id === id) {
      setActiveInput(updated);
      AsyncStorage.setItem('vinnoli_active_profile', JSON.stringify(updated)).catch(() => {});
    }
  };

  const setChartFavourite = (id: string, favourite: boolean) => {
    setSavedProfiles(prev => {
      const next = prev.map(profile => profile.id === id ? { ...profile, favourite } : profile);
      AsyncStorage.setItem('vinnoli_profiles', JSON.stringify(next)).catch(() => {});
      return next;
    });
    if (activeInput.id === id) selectProfile({ ...activeInput, favourite });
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

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    let heardChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (next) => {
      heardChange = true;
      setReduceMotion(next);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !heardChange) setReduceMotion(enabled);
    }).catch(() => {});
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  const theme = dark ? DARK_THEME : LIGHT_THEME;
  const t = useCallback((ta: string, en: string) => (lang === 'ta' ? ta : en), [lang]);

  // Memoised so screens only re-render when something they read actually changed.
  const value = useMemo<AppContextValue>(
    () => ({
        ready,
        onboarded,
        viewMode,
        setViewMode,
        lang,
        setLang,
        dark,
        toggleDark,
        ayanamsa,
        setAyanamsa,
        theme,
        t,
        activeInput,
        get chart() { return getChart(); },
        selectProfile,
        addFamilyProfile,
        deleteProfile,
        setChartFavourite,
        updateProfile,
        skipOnboarding,
        savedProfiles,
        lastOpenedChartId,
        markChartOpened,
        location,
        setLocation,
        locationConfirmed,
        confirmLocation,
        locationPickerOpen,
        openLocationPicker,
        initError,
        retryInit: () => {
          setReady(false);
          void hydrate();
        },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, onboarded, viewMode, lang, dark, ayanamsa, theme, t, activeInput, getChart, savedProfiles, lastOpenedChartId, markChartOpened, location, locationConfirmed, locationPickerOpen, initError, hydrate]
  );

  const appearance = useMemo(() => ({ theme, dark, lang, t, reduceMotion }), [theme, dark, lang, t, reduceMotion]);
  return (
    <AppearanceContext.Provider value={appearance}>
      <AppContext.Provider value={value}>{children}</AppContext.Provider>
    </AppearanceContext.Provider>
  );
}

export function useVinnoli() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useVinnoli must be used inside AppProvider');
  return ctx;
}
