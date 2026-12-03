import type { Pair } from './content';
import type { SatKind } from './saturn';

export interface KindInfo {
  title: Pair;
  tone: 'good' | 'mixed' | 'hard';
  /** one-line meaning for the 12-rasi table */
  short: Pair;
  /** what to expect */
  expect: Pair;
  dos: Pair[];
  notes: Pair[];
}

export const KIND: Record<SatKind, KindInfo> = {
  sade: {
    title: ['ஏழரைச் சனி', 'Sade Sati'],
    tone: 'hard',
    short: ['ஏழரைச் சனி', 'Sade Sati'],
    expect: [
      'சனி உங்கள் ராசிக்கு 12, 1, 2-ம் இடங்களில் சுமார் ஏழரை ஆண்டுகள் சஞ்சரிக்கும் காலம். பொறுப்பு, செலவு, தாமதம் கூடி மனம் சோதிக்கப்படும். ஆனால் இது வாழ்க்கைப் பாடம் தரும் காலம்; நேர்மையாக உழைப்பவருக்குப் பின்னர் நிலையான முன்னேற்றம் தரும்.',
      'Saturn passes through the 12th, 1st and 2nd signs from your Moon sign for about 7½ years. Responsibility, expenses and delays rise and you are tested — but it teaches, and honest effort is rewarded with lasting progress afterwards.',
    ],
    dos: [
      ['சனிக்கிழமை எள் தீபம் / ஆஞ்சநேயர் அல்லது சனீஸ்வரர் வழிபாடு', 'Til-oil lamp / Hanuman or Saneeswara prayer on Saturdays'],
      ['கடன், செலவை எழுதி வைத்துத் திட்டமிடுங்கள்', 'Write down and plan debts and expenses'],
      ['முதியவர்கள், தொழிலாளர்கள், ஏழைகளுக்கு உதவுங்கள்', 'Help the elderly, workers and the poor'],
      ['தினசரி நேரம் தவறாத ஒழுக்கம்; போதிய ஓய்வு; தவறாத உடல் பரிசோதனை', 'Keep a punctual routine, rest well and do regular health check-ups'],
    ],
    notes: [
      ['ஜாமீன் கையெழுத்து, அதிக ஆபத்துள்ள முதலீடு வேண்டாம்', 'No loan guarantees or high-risk investments'],
      ['அவசரமாக வேலை / தொழில் மாற்றம் செய்ய வேண்டாம்; நன்கு யோசிக்கவும்', 'Avoid hasty job or business changes; think it through'],
      ['பிறரை ஏமாற்றுதல், பொய், மது தவிர்க்கவும்', 'Avoid cheating, lies and alcohol'],
      ['ஜோதிடர் பயமுறுத்தினால் நம்பாதீர்கள்; தசா-புக்தியும் முக்கியம்', 'Do not be scared by anyone — your dasha and bhukti matter just as much'],
    ],
  },
  ardha: {
    title: ['அர்த்தாஷ்டமச் சனி', 'Ardhashtama Sani'],
    tone: 'hard',
    short: ['அர்த்தாஷ்டமச் சனி', 'Ardhashtama'],
    expect: [
      'ராசிக்கு 4-ம் இடத்தில் சனி (சுமார் 2½ ஆண்டு). தாயார் நலம், வீடு, வாகனம், மன அமைதி தொடர்பான செலவு/கவலை வரலாம். இடமாற்றம் அல்லது வீட்டில் பராமரிப்புச் செலவுகள் ஏற்படலாம்.',
      'Saturn in the 4th from your Moon (about 2½ years). Worry or expense around mother’s health, home, vehicles and peace of mind; maintenance or relocation costs are possible.',
    ],
    dos: [
      ['தாயாரைக் கவனித்து அவர் ஆசி பெறுங்கள்', 'Look after your mother and take her blessings'],
      ['வாகனம், வீட்டைப் பராமரிப்பில் வைத்திருங்கள்', 'Keep the vehicle and home well maintained'],
      ['தியானம், நடை, போதிய தூக்கம் மூலம் மனதை அமைதியாக்குங்கள்', 'Calm the mind with meditation, walks and sleep'],
      ['சனிக்கிழமை எள் தீபம்; பெருமாள் / ஆஞ்சநேயர் வழிபாடு', 'Til-oil lamp; Perumal / Hanuman prayer on Saturdays'],
    ],
    notes: [
      ['பெரிய வீடு / வாகனக் கடன் எடுப்பதில் நிதானம்', 'Be careful about large home or vehicle loans'],
      ['வேகமாக வாகனம் ஓட்டாதீர்கள்', 'Do not drive fast'],
      ['மனக்கவலையை உள்ளேயே வைத்துக்கொள்ளாமல் நம்பகமானவரிடம் பேசுங்கள்', 'Talk to someone you trust rather than bottling up worry'],
    ],
  },
  kandaka: {
    title: ['கண்டகச் சனி', 'Kandaka Sani'],
    tone: 'mixed',
    short: ['கண்டகச் சனி', 'Kandaka'],
    expect: [
      'ராசிக்கு 7 அல்லது 10-ம் இடத்தில் சனி. 7-ல் இருந்தால் வாழ்க்கைத்துணை, கூட்டாளி, பயணம் தொடர்பான பொறுப்பும் கவனமும் தேவை. 10-ல் இருந்தால் வேலைச் சுமை, பொறுப்பு உயர்வு, இடமாற்றம் வரலாம்; உழைப்புக்கு ஏற்ற பலன் பின்னர் கிடைக்கும்.',
      'Saturn in the 7th or 10th from your Moon. In the 7th, spouse, partners and travel need care and patience. In the 10th, workload, added responsibility and a transfer are possible; effort is rewarded in time.',
    ],
    dos: [
      ['வாழ்க்கைத்துணை / கூட்டாளியுடன் திறந்த மனதுடன் பேசுங்கள்', 'Talk openly with your spouse or partner'],
      ['வேலையில் நேரம் தவறாமல், பொறுப்புடன் செயல்படுங்கள்', 'Be punctual and responsible at work'],
      ['ஒப்பந்தங்களை எழுத்து வடிவில் தெளிவாக வைத்துக்கொள்ளுங்கள்', 'Keep agreements clear and in writing'],
      ['சனிக்கிழமை வழிபாடு; உழைப்பாளிகளுக்கு உதவி', 'Saturday prayer; help working people'],
    ],
    notes: [
      ['உறவிலும் தொழிலிலும் ஈகோ மோதலைத் தவிர்க்கவும்', 'Avoid ego clashes in relationships and at work'],
      ['கூட்டுத் தொழிலில் பணம் தொடர்பான விஷயங்களை எழுத்தில் வைக்கவும்', 'Keep money matters in business partnerships in writing'],
    ],
  },
  ashtama: {
    title: ['அஷ்டமச் சனி', 'Ashtama Sani'],
    tone: 'hard',
    short: ['அஷ்டமச் சனி', 'Ashtama'],
    expect: [
      'ராசிக்கு 8-ம் இடத்தில் சனி (சுமார் 2½ ஆண்டு). உடல்நலம், திடீர் தடைகள், பயணத்தில் கவனம் தேவை. மறைந்திருந்த விஷயங்கள் வெளிப்படலாம். பொறுமையும் திட்டமிடலும் பாதுகாப்பு தரும்.',
      'Saturn in the 8th from your Moon (about 2½ years). Health, sudden obstacles and travel need care, and hidden matters can surface. Patience and planning protect you.',
    ],
    dos: [
      ['முழு உடல் பரிசோதனை செய்து, மருத்துவ ஆலோசனையைப் பின்பற்றுங்கள்', 'Get a full health check-up and follow medical advice'],
      ['பயணத்துக்கு முன் வாகனம், ஆவணம் சரிபார்க்கவும்', 'Check vehicle and papers before travel'],
      ['அவசர நிதிக்கு சிறு சேமிப்பு வைத்திருங்கள்', 'Keep a small emergency fund'],
      ['சனிக்கிழமை எள் தீபம்; ஆஞ்சநேயர் வழிபாடு; தானம்', 'Til-oil lamp, Hanuman prayer and charity on Saturdays'],
    ],
    notes: [
      ['இரவுப் பயணம், ஆபத்தான சாகசம் தவிர்க்கவும்', 'Avoid night travel and risky adventures'],
      ['பிறருக்கு உத்தரவாதம் / கடன் ஜாமீன் வேண்டாம்', 'No guarantees or loan surety for others'],
      ['பயப்படத் தேவையில்லை — நிதானம் இருந்தால் கடந்துவிடலாம்', 'No need to fear — with calm care you pass through'],
    ],
  },
  good: {
    title: ['சாதகமான சனி', 'Favourable Saturn'],
    tone: 'good',
    short: ['சாதகமான சனி', 'Favourable'],
    expect: [
      'ராசிக்கு 3, 6 அல்லது 11-ம் இடத்தில் சனி — சனிக்கு மிக நல்ல இடங்கள். முயற்சிக்கு வெற்றி, எதிர்ப்பு வெல்லுதல், லாபம், நிலையான முன்னேற்றம் கிடைக்கும் காலம்.',
      'Saturn in the 3rd, 6th or 11th from your Moon — the best places for him. Effort succeeds, opposition is overcome, and gains and steady progress come.',
    ],
    dos: [
      ['புதிய முயற்சி, படிப்பு, தொழில் விரிவாக்கத்தை இப்போது தொடங்குங்கள்', 'Start new efforts, studies or expansion now'],
      ['லாபத்தில் ஒரு பகுதியைச் சேமிப்பு / முதலீடு செய்யுங்கள்', 'Save or invest part of what you gain'],
      ['நன்றியுடன் ஏழைகளுக்கு உதவுங்கள்; சனீஸ்வரர் அருள் நிலைக்கும்', 'Help the poor with gratitude to keep Saturn’s favour'],
    ],
    notes: [
      ['உங்கள் தசா-புக்தி சாதகமாக இல்லையெனில் பலன் குறையலாம்', 'If your dasha-bhukti is unfavourable, results can be reduced'],
      ['அலட்சியம், ஆடம்பரச் செலவு தவிர்க்கவும்', 'Avoid complacency and extravagant spending'],
    ],
  },
  mixed: {
    title: ['மிதமான சனி', 'Moderate Saturn'],
    tone: 'mixed',
    short: ['மிதமான சனி', 'Moderate'],
    expect: [
      'ராசிக்கு 5 அல்லது 9-ம் இடத்தில் சனி. பெரிய தடையில்லாத, கலவையான பலன் தரும் காலம். 5-ல் குழந்தைகள், கல்வி, மனக்குழப்பம் தொடர்பான கவனம்; 9-ல் பாக்கியம், தந்தை, உயர்கல்வி தொடர்பான தாமதம் ஏற்படலாம்.',
      'Saturn in the 5th or 9th from your Moon. A mixed period without major trouble. In the 5th, watch children, studies and mental clarity; in the 9th, fortune, father or higher studies may move slowly.',
    ],
    dos: [
      ['குழந்தைகள் / கல்வி / குருவுடனான உறவில் பொறுமை காட்டுங்கள்', 'Be patient with children, study and teachers'],
      ['தர்ம காரியம், கோவில் சேவை செய்யுங்கள்', 'Do charity and temple service'],
      ['தந்தை, பெரியவர்களை மதித்து ஆலோசனை பெறுங்கள்', 'Respect and consult father and elders'],
    ],
    notes: [
      ['முடிவுகளில் தாமதம் வந்தால் அவசரப்படாதீர்கள்', 'Do not rush if decisions are delayed'],
    ],
  },
};

/** What Saturn in each house from the Moon means, in everyday words. */
export const HOUSE_MEAN: Pair[] = [
  ['ஜென்ம சனி — மன அழுத்தம், உடல் சோர்வு, அதிகப் பொறுப்பு', 'Janma Sani — mental pressure, tiredness, heavy duties'],
  ['பாத சனி — குடும்பம், பணம், பேச்சில் கவனம்; படிப்படியாக நிவாரணம்', 'Paada Sani — care with family, money, speech; gradual relief'],
  ['தைரியம், முயற்சியில் வெற்றி, எதிரி வெல்லுதல்', 'Courage, success in effort, overcoming rivals'],
  ['தாய் நலம், வீடு/வாகனச் செலவு, மன அமைதி குறைவு', 'Mother’s health, home/vehicle costs, less peace of mind'],
  ['குழந்தை, கல்வி தொடர்பான கவலை; வழிபாடு நல்லது', 'Worry about children and study; prayer helps'],
  ['கடன், நோய், எதிரி மீது வெற்றி; வேலையில் நிலைப்பு', 'Victory over debts, illness, rivals; job stability'],
  ['வாழ்க்கைத்துணை, கூட்டாளி, பயணத்தில் கவனம்', 'Care in marriage, partnerships and travel'],
  ['உடல்நலம், திடீர் தடை, பயணத்தில் எச்சரிக்கை', 'Health, sudden obstacles, caution in travel'],
  ['பாக்கியம், தந்தை, உயர்கல்வியில் தாமதம்', 'Delays in fortune, father, higher studies'],
  ['வேலைச் சுமை, பொறுப்பு, இடமாற்றம்; உழைப்புக்குப் பலன்', 'Workload, responsibility, transfer; effort pays off'],
  ['லாபம், நண்பர் ஆதரவு, ஆசை நிறைவேறுதல்', 'Gains, friends’ support, wishes fulfilled'],
  ['விரய சனி — செலவு, தூக்கமின்மை, வெளியூர் பயணம்', 'Viraya Sani — expenses, poor sleep, travel away'],
];

export const PHASE_NAME: Pair[] = [
  ['ஜென்ம சனி (ஏழரையின் நடுக் காலம்)', 'Janma Sani (middle of Sade Sati)'],
  ['பாத சனி (ஏழரையின் இறுதிக் காலம்)', 'Paada Sani (last part of Sade Sati)'],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['', ''],
  ['விரய சனி (ஏழரையின் தொடக்கம்)', 'Viraya Sani (start of Sade Sati)'],
];
