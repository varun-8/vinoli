import { FullChartResult } from './chart';
import { PlanetId, RASIS } from './constants';
import { getSiderealPlanetPosition, getSunriseSunset } from './ephemeris';

export interface PersonalDailyInsight {
  isChandrashtamam: boolean;
  todayMoonSignTa: string;
  todayMoonSignEn: string;
  moonHouseFromNatal: number;
  rasiPalanTitleTa: string;
  rasiPalanTitleEn: string;
  rasiPalanBodyTa: string;
  rasiPalanBodyEn: string;
}

const MOON_HOUSE_PALAN: Record<number, { ta: string; en: string; descTa: string; descEn: string }> = {
  1: { ta: 'உற்சாகமான நாள்', en: 'Energetic Day', descTa: 'சந்திரன் ஜென்ம ராசியில் — புதிய எண்ணங்கள் மற்றும் சுறுசுறுப்பு அதிகரிக்கும்.', descEn: 'Moon in 1st from natal Moon — fresh energy and confidence.' },
  2: { ta: 'தன வரவு & குடும்ப நலம்', en: 'Finances & Family', descTa: 'சந்திரன் 2-ம் இடத்தில் — பேச்சில் இனிமை மற்றும் பண வரவு கூடும்.', descEn: 'Moon in 2nd — supportive for family harmony and finances.' },
  3: { ta: 'முயற்சிகளில் வெற்றி', en: 'Success in Efforts', descTa: 'சந்திரன் 3-ம் இடத்தில் — தைரியமும் புதிய முயற்சிகளில் வெற்றியும் கிட்டும்.', descEn: 'Moon in 3rd — courage, short trips, and steady progress.' },
  4: { ta: 'மன அமைதி & சுகம்', en: 'Domestic Peace', descTa: 'சந்திரன் 4-ம் இடத்தில் — தாயார் நலம் மற்றும் வீட்டுச் சுகம் கூடும்.', descEn: 'Moon in 4th — focus on home comfort and rest.' },
  5: { ta: 'சிந்தனை & படைப்பாற்றல்', en: 'Creativity & Wisdom', descTa: 'சந்திரன் 5-ம் இடத்தில் — பிள்ளைகள் நலம் மற்றும் ஆன்மீக நாட்டம் அதிகரிக்கும்.', descEn: 'Moon in 5th — good for learning, planning, and family.' },
  6: { ta: 'எதிர்ப்புகள் விலகும்', en: 'Overcoming Hurdles', descTa: 'சந்திரன் 6-ம் இடத்தில் — ஆரோக்கியம் மேம்படும், கடன்கள் குறையும்.', descEn: 'Moon in 6th — victory over obstacles and improved health.' },
  7: { ta: 'கூட்டாளிகள் ஆதரவு', en: 'Partnerships', descTa: 'சந்திரன் 7-ம் இடத்தில் — வாழ்க்கைத்துணை மற்றும் நண்பர்கள் ஆதரவு கிடைக்கும்.', descEn: 'Moon in 7th — harmonious interactions and travel.' },
  8: { ta: 'சந்திராஷ்டமம் — கவனம்', en: 'Chandrashtamam — Caution', descTa: 'சந்திரன் 8-ம் இடத்தில் — புதிய ஒப்பந்தங்கள், வாக்குவாதங்களைத் தவிர்க்கவும்.', descEn: 'Moon in 8th (Chandrashtamam) — avoid major decisions and stay calm.' },
  9: { ta: 'பாக்கியம் & அருள்', en: 'Fortune & Grace', descTa: 'சந்திரன் 9-ம் இடத்தில் — பெரியோர்கள் ஆசியும் அதிர்ஷ்டமும் துணை நிற்கும்.', descEn: 'Moon in 9th — auspicious for temple visits and guidance.' },
  10: { ta: 'தொழில் முன்னேற்றம்', en: 'Career Growth', descTa: 'சந்திரன் 10-ம் இடத்தில் — பணியிடத்தில் பாராட்டும் பொறுப்பும் கிடைக்கும்.', descEn: 'Moon in 10th — productive workday and recognition.' },
  11: { ta: 'லாபம் & மகிழ்ச்சி', en: 'Gains & Joy', descTa: 'சந்திரன் 11-ம் இடத்தில் — எதிர்பார்த்த லாபமும் நற்செய்தியும் வந்து சேரும்.', descEn: 'Moon in 11th — auspicious for gains and social ties.' },
  12: { ta: 'செலவுகளில் கவனம்', en: 'Rest & Budget', descTa: 'சந்திரன் 12-ம் இடத்தில் — சுப விரயங்கள் ஏற்படலாம்; ஓய்வு அவசியம்.', descEn: 'Moon in 12th — manage expenses and prioritize rest.' },
};

export function computePersonalDailyInsight(
  natalMoonSign: number,
  dateStr: string,
  lat: number,
  lng: number,
  timezone: string
): PersonalDailyInsight {
  const { sunrise } = getSunriseSunset(dateStr, lat, lng, timezone);
  const moonLon = getSiderealPlanetPosition('Mo', sunrise, 'lahiri').longitude;
  const todayMoonSign = Math.floor(moonLon / 30) % 12;
  const house = ((todayMoonSign - natalMoonSign + 12) % 12) + 1;
  const palan = MOON_HOUSE_PALAN[house];

  return {
    isChandrashtamam: house === 8,
    todayMoonSignTa: RASIS[todayMoonSign].ta,
    todayMoonSignEn: RASIS[todayMoonSign].en,
    moonHouseFromNatal: house,
    rasiPalanTitleTa: palan.ta,
    rasiPalanTitleEn: palan.en,
    rasiPalanBodyTa: palan.descTa,
    rasiPalanBodyEn: palan.descEn,
  };
}

export interface PariharaTemple {
  planet: PlanetId;
  templeTa: string;
  templeEn: string;
  locationTa: string;
  locationEn: string;
  reasonTa: string;
  reasonEn: string;
  simpleRemedyTa: string;
  simpleRemedyEn: string;
}

const NAVAGRAHA_TEMPLES: Record<PlanetId, Omit<PariharaTemple, 'reasonTa' | 'reasonEn'>> = {
  Su: { planet: 'Su', templeTa: 'சூரியனார் கோவில்', templeEn: 'Suryanar Koil', locationTa: 'தஞ்சாவூர் மாவட்டம்', locationEn: 'Thanjavur, TN', simpleRemedyTa: 'ஞாயிறு காலை சூரிய நமஸ்காரம் & கோதுமை தானம்', simpleRemedyEn: 'Sunday morning Surya Namaskar & wheat charity' },
  Mo: { planet: 'Mo', templeTa: 'திங்களூர் கைலாசநாதர் கோவில்', templeEn: 'Thingalur Kailasanathar', locationTa: 'திருவையாறு அருகே', locationEn: 'Near Thiruvaiyaru, TN', simpleRemedyTa: 'திங்கள்கிழமை பச்சரிசி தானம் & மன அமைதி தியானம்', simpleRemedyEn: 'Monday rice charity & calm evening meditation' },
  Ma: { planet: 'Ma', templeTa: 'வைத்தீஸ்வரன் கோவில்', templeEn: 'Vaitheeswaran Koil', locationTa: 'மயிலாடுதுறை மாவட்டம்', locationEn: 'Mayiladuthurai, TN', simpleRemedyTa: 'செவ்வாய்க்கிழமை முருகன் வழிபாடு & துவரம் பருப்பு தானம்', simpleRemedyEn: 'Tuesday Lord Murugan prayer & red lentil charity' },
  Me: { planet: 'Me', templeTa: 'திருவெண்காடு சுவேதாரண்யேஸ்வரர்', templeEn: 'Thiruvenkadu', locationTa: 'சீர்காழி அருகே', locationEn: 'Near Sirkazhi, TN', simpleRemedyTa: 'புதன்கிழமை பச்சைப் பயறு தானம் & விஷ்ணு சஹஸ்ரநாமம்', simpleRemedyEn: 'Wednesday green gram charity' },
  Ju: { planet: 'Ju', templeTa: 'ஆலங்குடி ஆபத்சகாயேஸ்வரர்', templeEn: 'Alangudi Guru Temple', locationTa: 'திருவாரூர் மாவட்டம்', locationEn: 'Tiruvarur, TN', simpleRemedyTa: 'வியாழக்கிழமை கொண்டைக்கடலை மாலை & பெரியோர் ஆசி', simpleRemedyEn: 'Thursday prayers & honoring elders/teachers' },
  Ve: { planet: 'Ve', templeTa: 'கஞ்சனூர் அக்னீஸ்வரர் கோவில்', templeEn: 'Kanjanur Sukran Temple', locationTa: 'கும்பகோணம் அருகே', locationEn: 'Near Kumbakonam, TN', simpleRemedyTa: 'வெள்ளிக்கிழமை நெய் தீபம் & மொச்சை தானம்', simpleRemedyEn: 'Friday ghee lamp lighting' },
  Sa: { planet: 'Sa', templeTa: 'திருநள்ளாறு தர்ப்பாரண்யேஸ்வரர்', templeEn: 'Thirunallar Saneeswaran', locationTa: 'காரைக்கால்', locationEn: 'Karaikal, PY', simpleRemedyTa: 'சனிக்கிழமை எள் தீபம் & ஏழைகளுக்கு அன்னதானம்', simpleRemedyEn: 'Saturday sesame oil lamp & food charity' },
  Ra: { planet: 'Ra', templeTa: 'திருநாகேஸ்வரம் நாகநாதசுவாமி', templeEn: 'Thirunageswaram', locationTa: 'கும்பகோணம் அருகே', locationEn: 'Near Kumbakonam, TN', simpleRemedyTa: 'ராகு காலத்தில் துர்க்கை அம்மன் வழிபாடு', simpleRemedyEn: 'Durga prayer during Rahu Kalam' },
  Ke: { planet: 'Ke', templeTa: 'கீழப்பெரும்பள்ளம் நாகநாதர்', templeEn: 'Keezhperumpallam', locationTa: 'பூம்புகார் அருகே', locationEn: 'Near Poompuhar, TN', simpleRemedyTa: 'விநாயகர் வழிபாடு & கொள்ளு தானம்', simpleRemedyEn: 'Lord Ganesha prayer & horse gram charity' },
};

export function getRecommendedTemples(chart: FullChartResult): PariharaTemple[] {
  const list: PariharaTemple[] = [];
  const added = new Set<PlanetId>();

  const pushPlanet = (pid: PlanetId, reasonTa: string, reasonEn: string) => {
    if (added.has(pid)) return;
    added.add(pid);
    list.push({ ...NAVAGRAHA_TEMPLES[pid], reasonTa, reasonEn });
  };

  if (chart.shaniPhase.active) {
    pushPlanet('Sa', chart.shaniPhase.titleTa, chart.shaniPhase.titleEn);
  }

  const kuja = chart.yogas.find((y) => y.id === 'kuja-dosha');
  if (kuja?.present) {
    pushPlanet('Ma', 'செவ்வாய் தோஷ பரிகாரம்', 'Sevvai Dosham remedy');
  }

  // Weakest planet in chart
  if (chart.weakest.id !== 'La') {
    pushPlanet(
      chart.weakest.id as PlanetId,
      `பலவீனமான ${chart.weakest.ta} பலம் பெற`,
      `Strengthen ${chart.weakest.en} (score ${chart.weakest.score})`
    );
  }

  // Current Mahadasha lord
  pushPlanet(
    chart.dasha.currentMahadasha.lord,
    `நடப்பு ${chart.dasha.currentMahadasha.lordTa} மகா தசை அருள் பெற`,
    `Align with active ${chart.dasha.currentMahadasha.lordEn} Mahadasha`
  );

  return list;
}
