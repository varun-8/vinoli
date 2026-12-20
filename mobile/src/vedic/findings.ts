import { NAKSHATRAS } from './constants';

export interface TarabalaResult {
  taraNumber: number; // 1..9
  nameEn: string;
  nameTa: string;
  auspicious: boolean;
  natureEn: 'Auspicious' | 'Neutral' | 'Avoid';
  natureTa: string;
  descriptionEn: string;
  descriptionTa: string;
}

const TARA_CYCLE = [
  { num: 1, en: 'Janma', ta: 'ஜென்ம தாரை', ok: false, natureEn: 'Neutral' as const, natureTa: 'மத்திமம்', descEn: 'Focus on self-care; avoid risky new starts.', descTa: 'உடல் நலத்தில் கவனம் தேவை; புதிய முயற்சிகள் தவிர்க்கவும்.' },
  { num: 2, en: 'Sampat', ta: 'சம்பத் தாரை', ok: true, natureEn: 'Auspicious' as const, natureTa: 'மிக நன்று', descEn: 'Wealth, financial gains, and prosperity.', descTa: 'பொருளாதார வளர்ச்சி, தன லாபம் தரும்.' },
  { num: 3, en: 'Vipat', ta: 'விபத் தாரை', ok: false, natureEn: 'Avoid' as const, natureTa: 'தவிர்க்கவும்', descEn: 'Obstacles and delays; avoid major launches.', descTa: 'தடைகள் வரலாம்; சுப காரியங்களைத் தவிர்க்கவும்.' },
  { num: 4, en: 'Kshema', ta: 'க்ஷேம தாரை', ok: true, natureEn: 'Auspicious' as const, natureTa: 'நன்று', descEn: 'Well-being, healing, and domestic peace.', descTa: 'நலம், ஆரோக்கியம் மற்றும் மன அமைதி தரும்.' },
  { num: 5, en: 'Pratyari', ta: 'பிரத்யரி தாரை', ok: false, natureEn: 'Avoid' as const, natureTa: 'தவிர்க்கவும்', descEn: 'Opposition or friction; stay patient.', descTa: 'எதிர்ப்புகள் வரலாம்; பொறுமை அவசியம்.' },
  { num: 6, en: 'Sadhaka', ta: 'சாதக தாரை', ok: true, natureEn: 'Auspicious' as const, natureTa: 'மிக நன்று', descEn: 'Achievement and success in endeavours.', descTa: 'எடுத்த காரியங்களில் வெற்றி நிச்சயம்.' },
  { num: 7, en: 'Naidhana', ta: 'நைதன தாரை', ok: false, natureEn: 'Avoid' as const, natureTa: 'தவிர்க்கவும்', descEn: 'High caution advised; postpone critical steps.', descTa: 'மிகவும் கவனம் தேவை; முக்கிய முடிவுகளைத் தள்ளிப் போடவும்.' },
  { num: 8, en: 'Mitra', ta: 'மித்ர தாரை', ok: true, natureEn: 'Auspicious' as const, natureTa: 'நன்று', descEn: 'Supportive alliances and helpful friends.', descTa: 'நண்பர்கள் மற்றும் உறவினர்களின் ஆதரவு கிடைக்கும்.' },
  { num: 9, en: 'Atimitra', ta: 'அதிமித்ர தாரை', ok: true, natureEn: 'Auspicious' as const, natureTa: 'மிக உத்தமம்', descEn: 'Supreme grace, protection, and harmony.', descTa: 'அதிர்ஷ்டம் மற்றும் தெய்வ அருள் நிறைந்த நாள்.' },
];

export function computeTarabala(janmaNakIdx: number, transitMoonNakIdx: number): TarabalaResult {
  const count = ((transitMoonNakIdx - janmaNakIdx + 27) % 27) + 1;
  const rem = count % 9;
  const taraIdx = rem === 0 ? 8 : rem - 1;
  const t = TARA_CYCLE[taraIdx];

  return {
    taraNumber: t.num,
    nameEn: `${t.en} Tara (${NAKSHATRAS[transitMoonNakIdx].en})`,
    nameTa: `${t.ta} (${NAKSHATRAS[transitMoonNakIdx].ta})`,
    auspicious: t.ok,
    natureEn: t.natureEn,
    natureTa: t.natureTa,
    descriptionEn: t.descEn,
    descriptionTa: t.descTa,
  };
}

export interface ShaniPhaseResult {
  active: boolean;
  phaseCode:
    | 'none'
    | 'sade-sati-rising'
    | 'sade-sati-peak'
    | 'sade-sati-setting'
    | 'ardhashtama-shani'
    | 'ashtama-shani'
    | 'kandaka-shani';
  titleEn: string;
  titleTa: string;
  houseFromMoon: number;
  noteEn: string;
  noteTa: string;
}

export function computeShaniTransitPhase(natalMoonSign: number, transitSaturnSign: number): ShaniPhaseResult {
  const house = ((transitSaturnSign - natalMoonSign + 12) % 12) + 1;

  if (house === 12) {
    return {
      active: true,
      phaseCode: 'sade-sati-rising',
      titleEn: 'Sade Sati — Rising Phase (12th from Moon)',
      titleTa: 'ஏழரை சனி — விரய சனி (12-ம் இடம்)',
      houseFromMoon: house,
      noteEn: 'First 2.5-year phase of Sade Sati; focus on disciplined expenses and rest.',
      noteTa: 'ஏழரை சனியின் முதல் 2.5 ஆண்டு காலம்; செலவுகளைக் கட்டுப்படுத்துவது நன்று.',
    };
  }
  if (house === 1) {
    return {
      active: true,
      phaseCode: 'sade-sati-peak',
      titleEn: 'Sade Sati — Peak Janma Shani (1st from Moon)',
      titleTa: 'ஏழரை சனி — ஜென்ம சனி (1-ம் இடம்)',
      houseFromMoon: house,
      noteEn: 'Middle 2.5-year phase directly over natal Moon; patience and steady effort bring maturity.',
      noteTa: 'ஜென்ம சனி காலம்; மன உறுதி மற்றும் பொறுமையுடன் செயல்படுவது அவசியம்.',
    };
  }
  if (house === 2) {
    return {
      active: true,
      phaseCode: 'sade-sati-setting',
      titleEn: 'Sade Sati — Setting Phase (2nd from Moon)',
      titleTa: 'ஏழரை சனி — பாத சனி (2-ம் இடம்)',
      houseFromMoon: house,
      noteEn: 'Final 2.5-year phase of Sade Sati; gradual relief in family and finances.',
      noteTa: 'ஏழரை சனியின் இறுதி 2.5 ஆண்டு காலம்; படிப்படியான முன்னேற்றம் உண்டு.',
    };
  }
  if (house === 8) {
    return {
      active: true,
      phaseCode: 'ashtama-shani',
      titleEn: 'Ashtama Shani (8th from Moon)',
      titleTa: 'அஷ்டம சனி (8-ம் இடம்)',
      houseFromMoon: house,
      noteEn: 'Saturn transits 8th from Moon; prioritize health, careful driving, and steady planning.',
      noteTa: 'ராசிக்கு 8-ல் சனி; உடல் நலம் மற்றும் பயணங்களில் கவனம் தேவை.',
    };
  }
  // 4th from Moon is Ardhashtama Shani (as in the Notes → Saturn tab); 7th and 10th are Kandaka Shani.
  if (house === 4) {
    return {
      active: true,
      phaseCode: 'ardhashtama-shani',
      titleEn: 'Ardhashtama Shani (4th from Moon)',
      titleTa: 'அர்த்தாஷ்டம சனி (4-ம் இடம்)',
      houseFromMoon: house,
      noteEn: 'Saturn transits 4th from Moon; look after peace of mind, home and mother, and avoid hasty property decisions.',
      noteTa: 'ராசிக்கு 4-ல் சனி; மன அமைதி, வீடு, தாயார் நலனில் கவனம் தேவை; அவசர சொத்து முடிவுகளைத் தவிர்க்கவும்.',
    };
  }
  if (house === 7 || house === 10) {
    return {
      active: true,
      phaseCode: 'kandaka-shani',
      titleEn: `Kandaka Shani (${house}th from Moon)`,
      titleTa: `கண்டக சனி (${house}-ம் இடம்)`,
      houseFromMoon: house,
      noteEn: 'Saturn in Kendra from Moon; hard work and perseverance pay off.',
      noteTa: 'கேந்திர சனி காலம்; கடின உழைப்புக்கு ஏற்ற பலன் கிடைக்கும்.',
    };
  }

  return {
    active: false,
    phaseCode: 'none',
    titleEn: 'Free from Sade Sati & Ashtama Shani',
    titleTa: 'ஏழரை / அஷ்டம சனி இல்லை',
    houseFromMoon: house,
    noteEn: `Saturn is in house ${house} from Moon — supportive or neutral transit.`,
    noteTa: `ராசிக்கு ${house}-ம் இடத்தில் சனி — சாதாரண/சாதகமான சஞ்சாரம்.`,
  };
}

export interface GocharaEval {
  id: string;
  houseFromMoon: number;
  favorableHouse: boolean;
  vedhaBy: string | null;
  status: 'favorable' | 'obstructed' | 'neutral';
}

// BPHS Gochara favorable houses from natal Moon and their Vedha (obstruction) house pairs.
const GOCHARA_VEDHA: Record<string, Record<number, number>> = {
  Su: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Mo: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Ma: { 3: 12, 6: 9, 11: 5 },
  Me: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Ju: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Ve: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Sa: { 3: 12, 6: 9, 11: 5 },
  Ra: { 3: 12, 6: 9, 11: 5 },
  Ke: { 3: 12, 6: 9, 11: 5 },
};

function isVedhaExempt(a: string, b: string): boolean {
  return (
    (a === 'Su' && b === 'Sa') ||
    (a === 'Sa' && b === 'Su') ||
    (a === 'Mo' && b === 'Me') ||
    (a === 'Me' && b === 'Mo')
  );
}

/**
 * Evaluate BPHS Gochara favorability and Vedha obstructions across all transiting planets.
 */
export function evaluateGocharaVedha(
  transits: { id: string; houseFromMoon: number }[]
): Record<string, GocharaEval> {
  const result: Record<string, GocharaEval> = {};
  for (const tr of transits) {
    const map = GOCHARA_VEDHA[tr.id];
    const vedhaHouse = map?.[tr.houseFromMoon];
    if (!vedhaHouse) {
      result[tr.id] = {
        id: tr.id,
        houseFromMoon: tr.houseFromMoon,
        favorableHouse: false,
        vedhaBy: null,
        status: 'neutral',
      };
      continue;
    }
    const blocker = transits.find(
      (other) =>
        other.id !== tr.id &&
        other.houseFromMoon === vedhaHouse &&
        !isVedhaExempt(tr.id, other.id)
    );
    result[tr.id] = {
      id: tr.id,
      houseFromMoon: tr.houseFromMoon,
      favorableHouse: true,
      vedhaBy: blocker ? blocker.id : null,
      status: blocker ? 'obstructed' : 'favorable',
    };
  }
  return result;
}
