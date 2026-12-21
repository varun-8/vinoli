import { SHODASAVARGA, VargaMeta } from './constants';
import { snapSegmentBoundary, zodiacLongitude } from './zodiacSegments';

/** Calculate the sign in a supported chart; never fabricate an unsupported varga. */
export function getDivisionalSign(longitude: number, division: number): number {
  const lon = zodiacLongitude(longitude);
  const sign = Math.floor(lon / 30);
  const degInSign = lon - sign * 30;
  // At an internal boundary use the incoming segment. Clamp only the last
  // segment: sign computation handles an actual sign boundary independently.
  const partIndex = Math.min(division - 1, Math.floor(snapSegmentBoundary(degInSign * division / 30)));

  switch (division) {
    case 1: // Rasi
      return sign;
    case 2: { // Hora (Parashara: odd signs Sun=Leo(4)/Moon=Can(3), even signs Moon/Sun)
      const isOdd = sign % 2 === 0; // Aries=0 is odd sign (1st)
      if (isOdd) return partIndex === 0 ? 4 : 3;
      return partIndex === 0 ? 3 : 4;
    }
    case 3: // Drekkana (1, 5, 9 from sign)
      return (sign + partIndex * 4) % 12;
    case 4: // Chaturthamsa (1, 4, 7, 10 from sign)
      return (sign + partIndex * 3) % 12;
    case 5: { // Panchamsa (Odd: Ari, Aqu, Sag, Gem, Lib; Even: Tau, Vir, Pis, Cap, Sco)
      const oddMap = [0, 10, 8, 2, 6];
      const evenMap = [1, 5, 11, 9, 7];
      return sign % 2 === 0 ? oddMap[partIndex] : evenMap[partIndex];
    }
    case 6: { // Shashthamsa (Odd: from Ari; Even: from Lib)
      const start = sign % 2 === 0 ? 0 : 6;
      return (start + partIndex) % 12;
    }
    case 7: { // Saptamsa (odd: from same sign; even: from 7th sign)
      const start = sign % 2 === 0 ? sign : (sign + 6) % 12;
      return (start + partIndex) % 12;
    }
    case 8: { // Ashtamsa (Movable->Ari, Fixed->Sag, Dual->Leo)
      const startMap = [0, 8, 4];
      return (startMap[sign % 3] + partIndex) % 12;
    }
    case 9: { // Navamsa (Fiery->Ari, Earthy->Cap, Airy->Lib, Watery->Can)
      const elementMod = sign % 4;
      const startMap = [0, 9, 6, 3];
      return (startMap[elementMod] + partIndex) % 12;
    }
    case 10: { // Dasamsa (odd: same sign; even: 9th from sign)
      const start = sign % 2 === 0 ? sign : (sign + 8) % 12;
      return (start + partIndex) % 12;
    }
    case 11: { // Rudramsa (Jagannatha Hora / Sanjay Rath): start = the sign number counted backwards from Aries
      // (Aries->Aries, Taurus->Pisces, Gemini->Aquarius ...), then forward by part.
      return ((12 - sign) % 12 + partIndex) % 12;
    }
    case 12: // Dwadasamsa (from same sign)
      return (sign + partIndex) % 12;
    case 16: { // Shodashamsa (Movable->Ari, Fixed->Leo, Dual->Sag)
      const startMap = [0, 4, 8];
      return (startMap[sign % 3] + partIndex) % 12;
    }
    case 20: { // Vimsamsa (Movable->Ari, Fixed->Sag, Dual->Leo)
      const startMap = [0, 8, 4];
      return (startMap[sign % 3] + partIndex) % 12;
    }
    case 24: { // Chaturvimsamsa (odd->Leo, even->Can)
      const start = sign % 2 === 0 ? 4 : 3;
      return (start + partIndex) % 12;
    }
    case 27: { // Bhamsa (Fiery->Ari, Earthy->Can, Airy->Lib, Watery->Cap)
      const startMap = [0, 3, 6, 9];
      return (startMap[sign % 4] + partIndex) % 12;
    }
    case 30: { // Trimsamsa (Parashara unequal parts)
      const isOdd = sign % 2 === 0;
      if (isOdd) {
        if (degInSign < 5) return 0;   // Aries (Ma)
        if (degInSign < 10) return 10; // Aquarius (Sa)
        if (degInSign < 18) return 8;  // Sagittarius (Ju)
        if (degInSign < 25) return 2;  // Gemini (Me)
        return 6;                      // Libra (Ve)
      } else {
        if (degInSign < 5) return 1;   // Taurus (Ve)
        if (degInSign < 12) return 5;  // Virgo (Me)
        if (degInSign < 20) return 11; // Pisces (Ju)
        if (degInSign < 25) return 9;  // Capricorn (Sa)
        return 7;                      // Scorpio (Ma)
      }
    }
    case 40: { // Khavedamsa (odd->Ari, even->Lib)
      const start = sign % 2 === 0 ? 0 : 6;
      return (start + partIndex) % 12;
    }
    case 45: { // Akshavedamsa (Movable->Ari, Fixed->Leo, Dual->Sag)
      const startMap = [0, 4, 8];
      return (startMap[sign % 3] + partIndex) % 12;
    }
    case 60: // Shashtiamsa
      return (sign + partIndex) % 12;
    default:
      throw new RangeError(`Unsupported divisional chart D${division}`);
  }
}

export interface DivisionalChartResult {
  meta: VargaMeta;
  lagnaSign: number;
  positions: Record<string, number>; // GrahaId -> 0..11 sign
}

export function computeAllShodasavarga(
  longitudes: Record<string, number>
): DivisionalChartResult[] {
  return SHODASAVARGA.map((meta) => {
    const positions: Record<string, number> = {};
    for (const [id, lon] of Object.entries(longitudes)) {
      positions[id] = getDivisionalSign(lon, meta.division);
    }
    return {
      meta,
      lagnaSign: positions['La'] ?? 0,
      positions,
    };
  });
}
