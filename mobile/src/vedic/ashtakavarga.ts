import { RASIS } from './constants';

type ClassicPlanet = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa';
type RefPoint = ClassicPlanet | 'La';

// Parashara BPHS exact benefic house offsets (1-based) for each planet from 8 reference points
export const BAV_TABLES: Readonly<Record<ClassicPlanet, Readonly<Record<RefPoint, readonly number[]>>>> = {
  Su: {
    Su: [1, 2, 4, 7, 8, 9, 10, 11],
    Mo: [3, 6, 10, 11],
    Ma: [1, 2, 4, 7, 8, 9, 10, 11],
    Me: [3, 5, 6, 9, 10, 11, 12],
    Ju: [5, 6, 9, 11],
    Ve: [6, 7, 12],
    Sa: [1, 2, 4, 7, 8, 9, 10, 11],
    La: [3, 4, 6, 10, 11, 12],
  },
  Mo: {
    Su: [3, 6, 7, 8, 10, 11],
    Mo: [1, 3, 6, 7, 9, 10, 11],
    Ma: [2, 3, 5, 6, 10, 11],
    Me: [1, 3, 4, 5, 7, 8, 10, 11],
    Ju: [1, 2, 4, 7, 8, 10, 11],
    Ve: [3, 4, 5, 7, 9, 10, 11],
    Sa: [3, 5, 6, 11],
    La: [3, 6, 10, 11],
  },
  Ma: {
    Su: [3, 5, 6, 10, 11],
    Mo: [3, 6, 11],
    Ma: [1, 2, 4, 7, 8, 10, 11],
    Me: [3, 5, 6, 11],
    Ju: [6, 10, 11, 12],
    Ve: [6, 8, 11, 12],
    Sa: [1, 4, 7, 8, 9, 10, 11],
    La: [1, 3, 6, 10, 11],
  },
  Me: {
    Su: [5, 6, 9, 11, 12],
    Mo: [2, 4, 6, 8, 10, 11],
    Ma: [1, 2, 4, 7, 8, 9, 10, 11],
    Me: [1, 3, 5, 6, 9, 10, 11, 12],
    Ju: [6, 8, 11, 12],
    Ve: [1, 2, 3, 4, 5, 8, 9, 11],
    Sa: [1, 2, 4, 7, 8, 9, 10, 11],
    La: [1, 2, 4, 6, 8, 10, 11],
  },
  Ju: {
    Su: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Mo: [2, 5, 7, 9, 11],
    Ma: [1, 2, 4, 7, 8, 10, 11],
    Me: [1, 2, 4, 5, 6, 9, 10, 11],
    Ju: [1, 2, 3, 4, 7, 8, 10, 11],
    Ve: [2, 5, 6, 9, 10, 11],
    Sa: [3, 5, 6, 12],
    La: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  Ve: {
    Su: [8, 11, 12],
    Mo: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Ma: [3, 4, 6, 9, 11, 12],
    Me: [3, 5, 6, 9, 11],
    Ju: [5, 8, 9, 10, 11],
    Ve: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Sa: [3, 4, 5, 8, 9, 10, 11],
    La: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  Sa: {
    Su: [1, 2, 4, 7, 8, 10, 11],
    Mo: [3, 6, 11],
    Ma: [3, 5, 6, 10, 11, 12],
    Me: [6, 8, 9, 10, 11, 12],
    Ju: [5, 6, 11, 12],
    Ve: [6, 11, 12],
    Sa: [3, 5, 6, 11],
    La: [1, 3, 4, 6, 10, 11],
  },
};

export interface AshtakavargaResult {
  bav: Record<ClassicPlanet, number[]>; // 12 signs (0..11) bindus for each planet
  sav: number[]; // 12 signs (0..11) total Sarvashtakavarga bindus (sum = 337)
  strongestSign: { signIndex: number; en: string; ta: string; bindus: number };
  weakestSign: { signIndex: number; en: string; ta: string; bindus: number };
}

export function computeAshtakavarga(signPositions: Record<string, number>): AshtakavargaResult {
  const classics: ClassicPlanet[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];
  const refs: RefPoint[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'La'];

  const bav = {} as Record<ClassicPlanet, number[]>;
  const sav = new Array(12).fill(0);

  for (const p of classics) {
    const arr = new Array(12).fill(0);
    for (const ref of refs) {
      const refSign = signPositions[ref];
      if (!Number.isInteger(refSign) || refSign < 0 || refSign > 11) throw new RangeError('Missing or invalid D1 sign: ' + ref);
      for (const offset of BAV_TABLES[p][ref]) {
        const targetSign = (refSign + offset - 1) % 12;
        arr[targetSign] += 1;
      }
    }
    bav[p] = arr;
    for (let s = 0; s < 12; s++) {
      sav[s] += arr[s];
    }
  }

  let maxIdx = 0;
  let minIdx = 0;
  for (let i = 1; i < 12; i++) {
    if (sav[i] > sav[maxIdx]) maxIdx = i;
    if (sav[i] < sav[minIdx]) minIdx = i;
  }

  return {
    bav,
    sav,
    strongestSign: {
      signIndex: maxIdx,
      en: RASIS[maxIdx].en,
      ta: RASIS[maxIdx].ta,
      bindus: sav[maxIdx],
    },
    weakestSign: {
      signIndex: minIdx,
      en: RASIS[minIdx].en,
      ta: RASIS[minIdx].ta,
      bindus: sav[minIdx],
    },
  };
}
