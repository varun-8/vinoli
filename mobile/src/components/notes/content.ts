import type { PlanetId } from '../../vedic/constants';

export type Pair = [ta: string, en: string];

export interface GrahaNote {
  id: PlanetId;
  nick: Pair; // title
  who: Pair; // plain explanation
  rules: Pair; // what it governs
  day: Pair;
  deity: Pair;
  color: Pair;
  grain: Pair;
  gem: Pair;
  years: number; // Vimshottari years
  sub: Pair; // what its sub-period (bhukti) tends to bring
  strong: Pair;
  weak: Pair;
  dos: Pair[];
  donts: Pair[];
  remedy: Pair[];
}

export const GRAHA_NOTES: Record<PlanetId, GrahaNote> = {
  Su: {
    id: 'Su',
    nick: ['ஆத்மகாரகன் · அரசன்', 'Soul · the King'],
    who: [
      'சூரியன் நம் ஆத்மா, தன்னம்பிக்கை, தலைமைப் பண்பு மற்றும் தந்தையைக் குறிக்கும் ஒளிக்கிரகம். அரசு, அதிகாரம், பதவி, கௌரவம் ஆகியவற்றுக்கும் இவரே காரகர்.',
      'The Sun stands for your soul, confidence, leadership and father. It also rules government, authority, status and self-respect.',
    ],
    rules: ['தந்தை · அரசு வேலை · பதவி · ஆரோக்கியம் (எலும்பு, கண், இதயம்)', 'Father · government · position · vitality (bones, eyes, heart)'],
    day: ['ஞாயிற்றுக்கிழமை', 'Sunday'],
    deity: ['சூரிய நாராயணர் · சிவன்', 'Surya Narayana · Shiva'],
    color: ['சிவப்பு · செம்பு', 'Red · copper'],
    grain: ['கோதுமை', 'Wheat'],
    gem: ['மாணிக்கம்', 'Ruby'],
    years: 6,
    sub: ['அதிகாரம், தந்தை/அரசு தொடர்பான விஷயங்கள், ஆரோக்கிய கவனம்', 'Authority, father/government matters, health attention'],
    strong: ['மரியாதை, பதவி உயர்வு, அரசு ஆதரவு, தன்னம்பிக்கை உயரும். தந்தை வழி நன்மை கிட்டும்.', 'Respect, promotion, official support and confidence rise. Benefits come through father or seniors.'],
    weak: ['ஈகோ மோதல்கள், உயர் அதிகாரிகளுடன் கருத்து வேறுபாடு, தந்தை உடல்நலம், கண்/இதய கவனம் தேவை.', 'Ego clashes, friction with seniors, father’s health, and eye/heart care need attention.'],
    dos: [
      ['காலையில் சீக்கிரம் எழுந்து சூரிய ஒளியில் சில நிமிடம் நிற்கவும்', 'Wake early and take a few minutes of morning sunlight'],
      ['தந்தை, பெரியவர்கள், ஆசிரியர்களை மதித்து ஆசி பெறவும்', 'Respect and take blessings from father, elders and teachers'],
      ['ஒழுக்கமான தினசரி வழக்கம் வைத்துக்கொள்ளவும்', 'Keep a disciplined daily routine'],
      ['அரசு ஆவணங்கள், வரி விவரங்களை சரியாக வைத்திருக்கவும்', 'Keep government papers and taxes in order'],
    ],
    donts: [
      ['அகங்காரத்துடன் பேசுவதையும், அதிகாரிகளுடன் வாதிடுவதையும் தவிர்க்கவும்', 'Avoid arrogance and arguing with authorities'],
      ['தந்தையுடன் கடுமையான சொற்களைத் தவிர்க்கவும்', 'Do not speak harshly to your father'],
      ['அரசு விதிகளை மீறாதீர்கள்', 'Do not break rules or laws'],
      ['வெயிலில் நீண்ட நேரம் தண்ணீரின்றி இருக்க வேண்டாம்', 'Avoid long hours in the sun without water'],
    ],
    remedy: [
      ['ஞாயிற்றுக்கிழமை சிவன் / சூரிய நாராயணர் வழிபாடு', 'Worship Shiva / Surya on Sundays'],
      ['ஆதித்ய ஹிருதயம் அல்லது சூரிய நமஸ்காரம்', 'Aditya Hridayam or Surya Namaskar'],
      ['கோதுமை அல்லது செம்பு பொருள் தானம்', 'Donate wheat or copper items'],
    ],
  },
  Mo: {
    id: 'Mo',
    nick: ['மனோகாரகன் · அன்னை', 'Mind · the Mother'],
    who: [
      'சந்திரன் நம் மனம், உணர்வுகள், தாய் மற்றும் மன அமைதியைக் குறிக்கிறது. உங்கள் ராசி என்பது பிறந்த நேரத்தில் சந்திரன் இருந்த ராசியே.',
      'The Moon stands for your mind, emotions, mother and peace. Your Rasi is simply the sign the Moon was in when you were born.',
    ],
    rules: ['மனம் · தாய் · தூக்கம் · தண்ணீர் · மக்கள் ஆதரவு', 'Mind · mother · sleep · water · public support'],
    day: ['திங்கட்கிழமை', 'Monday'],
    deity: ['பார்வதி · அம்மன் · சிவன்', 'Parvati · Amman · Shiva'],
    color: ['வெள்ளை', 'White'],
    grain: ['பச்சரிசி', 'Raw rice'],
    gem: ['முத்து', 'Pearl'],
    years: 10,
    sub: ['மன நிலை, தாய், வீடு, பயணம் தொடர்பான மாற்றங்கள்', 'Changes in mood, mother, home and travel'],
    strong: ['மன அமைதி, தாய் ஆதரவு, மக்கள் செல்வாக்கு, வீடு/வாகன சுகம் கூடும்.', 'Calm mind, mother’s support, popularity, comfort at home.'],
    weak: ['மன ஊசலாட்டம், தூக்கமின்மை, பயம், தாய் உடல்நலம், அடிக்கடி மனநிலை மாற்றம்.', 'Mood swings, poor sleep, anxiety, mother’s health.'],
    dos: [
      ['தினமும் போதுமான தூக்கம், தண்ணீர் அருந்துதல்', 'Sleep well and drink enough water'],
      ['தாயுடன் நேரம் செலவிடுங்கள்; அவர் ஆசி பெறுங்கள்', 'Spend time with your mother and take her blessings'],
      ['தியானம், பிராணாயாமம் போன்ற மன அமைதி பயிற்சிகள்', 'Meditation and breathing practice'],
      ['முக்கிய முடிவுகளை மனம் அமைதியாக இருக்கும் போது எடுக்கவும்', 'Decide important things when your mind is calm'],
    ],
    donts: [
      ['உணர்ச்சி வேகத்தில் பெரிய முடிவு எடுக்க வேண்டாம்', 'Do not make big decisions in a flood of emotion'],
      ['இரவு தாமதமாக விழித்திருப்பதைத் தவிர்க்கவும்', 'Avoid staying up late'],
      ['தாயின் மனம் நோகும்படி பேச வேண்டாம்', 'Do not hurt your mother’s feelings'],
      ['அதிக கவலை, தேவையற்ற பயத்தை வளர்க்காதீர்கள்', 'Do not feed needless worry'],
    ],
    remedy: [
      ['திங்கட்கிழமை அம்மன் / சிவன் வழிபாடு', 'Worship Amman / Shiva on Mondays'],
      ['பௌர்ணமி நாளில் விளக்கேற்றி வழிபடுதல்', 'Light a lamp on full-moon days'],
      ['பச்சரிசி, பால் தானம்', 'Donate raw rice or milk'],
    ],
  },
  Ma: {
    id: 'Ma',
    nick: ['பூமிகாரகன் · சேனாதிபதி', 'Land · the Commander'],
    who: [
      'செவ்வாய் தைரியம், சக்தி, உழைப்பு, சகோதரர்கள் மற்றும் நிலம், சொத்தைக் குறிக்கும் கிரகம். உடலில் இரத்தம், தசைக்கும் இவரே காரகர்.',
      'Mars is courage, drive, hard work, siblings, land and property. It also governs blood and muscle.',
    ],
    rules: ['தைரியம் · சகோதரர் · நிலம் · வீடு · இரத்தம்', 'Courage · siblings · land · house · blood'],
    day: ['செவ்வாய்க்கிழமை', 'Tuesday'],
    deity: ['முருகன்', 'Lord Murugan'],
    color: ['சிவப்பு', 'Red'],
    grain: ['துவரை', 'Toor dal'],
    gem: ['பவளம்', 'Red coral'],
    years: 7,
    sub: ['சுறுசுறுப்பு, சொத்து விஷயம், சகோதரர் தொடர்பு; கோபம் கூடலாம்', 'Energy, property matters, siblings; temper may rise'],
    strong: ['துணிச்சல், வெற்றி, சொத்து/நில லாபம், போட்டியில் வெற்றி.', 'Boldness, victory, property gains, success in competition.'],
    weak: ['அவசரம், கோபம், விபத்து/காயம், சகோதர மனக்கசப்பு, சொத்து வழக்கு.', 'Haste, anger, accidents, sibling friction, property disputes.'],
    dos: [
      ['தினசரி உடற்பயிற்சி, நடைப்பயிற்சி மூலம் சக்தியைச் சரியாகச் செலவிடுங்கள்', 'Channel energy through daily exercise'],
      ['சொத்து, நில ஆவணங்களை சரிபார்த்து வைத்திருங்கள்', 'Keep property papers verified and safe'],
      ['சகோதரர்களுடன் இணக்கமாக இருங்கள்', 'Stay on good terms with siblings'],
      ['முருகனை வழிபடுங்கள்; தைரியம் கூடும்', 'Pray to Murugan for strength'],
    ],
    donts: [
      ['கோபத்தில் பேசுவதையோ செயல்படுவதையோ தவிர்க்கவும்', 'Do not speak or act in anger'],
      ['வேகமாக வாகனம் ஓட்டுவது, ஆபத்தான முயற்சிகள் வேண்டாம்', 'Avoid rash driving and risky ventures'],
      ['பிறர் சொத்து தொடர்பாக வாக்குவாதம் தவிர்க்கவும்', 'Avoid property quarrels'],
      ['அதிக காரம், புளிப்பு உணவைக் குறைக்கவும்', 'Cut down on very spicy or sour food'],
    ],
    remedy: [
      ['செவ்வாய்க்கிழமை முருகன் கோவிலில் வழிபாடு', 'Visit a Murugan temple on Tuesdays'],
      ['கந்த சஷ்டி கவசம் படித்தல்', 'Recite Kanda Sashti Kavasam'],
      ['துவரம் பருப்பு தானம்', 'Donate toor dal'],
    ],
  },
  Me: {
    id: 'Me',
    nick: ['வித்யாகாரகன் · இளவரசன்', 'Intellect · the Prince'],
    who: [
      'புதன் அறிவு, பேச்சு, கல்வி, கணக்கு, வியாபாரம் மற்றும் தொடர்புத் திறனைக் குறிக்கிறது. நரம்பு, தோல் ஆரோக்கியத்துக்கும் காரகர்.',
      'Mercury is intellect, speech, learning, maths, trade and communication. It also governs nerves and skin.',
    ],
    rules: ['கல்வி · பேச்சு · வியாபாரம் · கணக்கு · எழுத்து', 'Education · speech · business · accounts · writing'],
    day: ['புதன்கிழமை', 'Wednesday'],
    deity: ['பெருமாள் (விஷ்ணு)', 'Perumal (Vishnu)'],
    color: ['பச்சை', 'Green'],
    grain: ['பாசிப்பயறு', 'Green gram'],
    gem: ['மரகதம்', 'Emerald'],
    years: 17,
    sub: ['படிப்பு, வியாபாரம், பேச்சு, ஒப்பந்தம், பயணம்', 'Study, trade, speech, contracts and travel'],
    strong: ['கல்வி வெற்றி, வியாபார லாபம், நல்ல பேச்சுத்திறன், புதிய திறன்கள் வளரும்.', 'Success in study, business gains, good speech, new skills.'],
    weak: ['குழப்பம், தவறான புரிதல், ஒப்பந்த சிக்கல், தோல்/நரம்பு பிரச்சினை, அதிகப் பேச்சு.', 'Confusion, misunderstandings, contract trouble, skin/nerve issues.'],
    dos: [
      ['புதிய திறன்களைக் கற்றுக்கொள்ளுங்கள்; படிப்பதற்கு இந்தக் காலம் உதவும்', 'Learn new skills; study supports you now'],
      ['ஒப்பந்தம், கணக்கு, ஆவணங்களை இருமுறை சரிபார்க்கவும்', 'Double-check contracts, accounts and papers'],
      ['பேசும் முன் யோசித்து தெளிவாகப் பேசுங்கள்', 'Think before you speak; be clear'],
      ['புதன்கிழமை பெருமாளை வழிபடுங்கள்', 'Pray to Perumal on Wednesdays'],
    ],
    donts: [
      ['படிக்காமல் கையெழுத்து போடாதீர்கள்', 'Never sign without reading'],
      ['பொய், மிகைப்படுத்தல், வதந்தி பரப்புவதைத் தவிர்க்கவும்', 'Avoid lies, exaggeration and gossip'],
      ['குழப்பமான நிலையில் அவசர முடிவு வேண்டாம்', 'No hasty decisions while confused'],
      ['அதிக சிந்தனையால் தூக்கத்தை இழக்காதீர்கள்', 'Do not lose sleep to overthinking'],
    ],
    remedy: [
      ['புதன்கிழமை பெருமாள் கோவிலில் துளசி அர்ப்பணம்', 'Offer tulsi at a Perumal temple on Wednesdays'],
      ['விஷ்ணு சகஸ்ரநாமம் கேட்டல்/படித்தல்', 'Listen to or read Vishnu Sahasranamam'],
      ['பாசிப்பயறு, பச்சை ஆடை தானம்', 'Donate green gram or green cloth'],
    ],
  },
  Ju: {
    id: 'Ju',
    nick: ['புத்ரகாரகன் · குரு', 'Children · the Guru'],
    who: [
      'குரு ஞானம், செல்வம், குழந்தைகள், ஆசிரியர் மற்றும் தெய்வ அருளைக் குறிக்கும் மிகச் சுபக் கிரகம். இவர் பார்வை பல தோஷங்களைக் குறைக்கும்.',
      'Jupiter is wisdom, wealth, children, teachers and grace — the most benefic planet. Its aspect softens many difficulties.',
    ],
    rules: ['ஞானம் · குழந்தைகள் · செல்வம் · ஆசிரியர் · ஆன்மிகம்', 'Wisdom · children · wealth · teachers · spirituality'],
    day: ['வியாழக்கிழமை', 'Thursday'],
    deity: ['தட்சிணாமூர்த்தி · குரு', 'Dakshinamurthy · Guru'],
    color: ['மஞ்சள்', 'Yellow'],
    grain: ['கொண்டைக்கடலை', 'Chickpea'],
    gem: ['புஷ்பராகம்', 'Yellow sapphire'],
    years: 16,
    sub: ['நல்ல வாய்ப்பு, ஆசி, குழந்தை, கல்வி, செல்வ வளர்ச்சி', 'Opportunity, blessings, children, learning, growth of wealth'],
    strong: ['செல்வ வளர்ச்சி, குழந்தை பாக்கியம், நல்ல ஆசிரியர்/வழிகாட்டி, சமூக மரியாதை.', 'Growth of wealth, children, good guidance and respect.'],
    weak: ['அதிக நம்பிக்கை, தேவையற்ற செலவு, எடை/கொழுப்பு, ஆசிரியர்/பெரியவர்களுடன் மனக்கசப்பு.', 'Over-optimism, careless spending, weight gain, friction with elders.'],
    dos: [
      ['குரு, ஆசிரியர், பெரியோர்களின் ஆலோசனை பெறுங்கள்', 'Seek advice from gurus, teachers and elders'],
      ['கல்வி, தானம், உதவி செய்வதில் ஈடுபடுங்கள்', 'Invest in learning, charity and helping others'],
      ['சேமிப்பு, முதலீட்டை முறையாகத் திட்டமிடுங்கள்', 'Plan savings and investments properly'],
      ['வியாழக்கிழமை தட்சிணாமூர்த்தி / குருவை வழிபடுங்கள்', 'Pray to Dakshinamurthy on Thursdays'],
    ],
    donts: [
      ['அளவுக்கு மீறிய நம்பிக்கையில் ஆபத்தான முதலீடு வேண்டாம்', 'No risky investments out of over-confidence'],
      ['பெரியவர்கள், ஆசிரியர்களை அவமதிக்க வேண்டாம்', 'Never disrespect elders or teachers'],
      ['வாக்குறுதி அளித்துவிட்டு மறக்காதீர்கள்', 'Do not make promises you will not keep'],
      ['அதிக இனிப்பு, எண்ணெய் உணவைத் தவிர்க்கவும்', 'Limit sweets and oily food'],
    ],
    remedy: [
      ['வியாழக்கிழமை குரு ஸ்தலம் / தட்சிணாமூர்த்தி வழிபாடு', 'Visit a Guru temple / Dakshinamurthy on Thursdays'],
      ['மஞ்சள் நிற மலர், கொண்டைக்கடலை சுண்டல் தானம்', 'Offer yellow flowers; donate chickpea sundal'],
      ['மாணவர்களுக்கு புத்தகம், கல்வி உதவி', 'Help students with books or fees'],
    ],
  },
  Ve: {
    id: 'Ve',
    nick: ['களத்திரகாரகன் · சுக்ராச்சாரியார்', 'Spouse · Love & Luxury'],
    who: [
      'சுக்கிரன் திருமணம், வாழ்க்கைத்துணை, அன்பு, அழகு, கலை, வாகனம் மற்றும் சுகபோகத்தைக் குறிக்கிறது.',
      'Venus is marriage, spouse, love, beauty, arts, vehicles and comforts.',
    ],
    rules: ['திருமணம் · துணை · கலை · வாகனம் · சுகம்', 'Marriage · spouse · arts · vehicles · luxury'],
    day: ['வெள்ளிக்கிழமை', 'Friday'],
    deity: ['மகாலட்சுமி', 'Mahalakshmi'],
    color: ['வெள்ளை · இளஞ்சிவப்பு', 'White · pink'],
    grain: ['மொச்சை', 'Field beans'],
    gem: ['வைரம்', 'Diamond'],
    years: 20,
    sub: ['திருமணம், உறவு, வாகனம், ஆடம்பரம், கலை தொடர்பான நிகழ்வுகள்', 'Marriage, relationships, vehicles, luxury and arts'],
    strong: ['திருமண யோகம், வாழ்க்கைத்துணை சுகம், வாகனம்/வீடு, கலை-பொழுதுபோக்கு வெற்றி.', 'Marriage luck, a happy partner, vehicles/home, success in arts.'],
    weak: ['உறவில் சிக்கல், அதிக ஆடம்பர செலவு, சுகபோக நாட்டம், சர்க்கரை/ஹார்மோன் கவனம்.', 'Relationship strain, overspending on luxury, indulgence, sugar/hormone care.'],
    dos: [
      ['வாழ்க்கைத்துணைக்கு நேரம் கொடுத்து அன்பாகப் பேசுங்கள்', 'Give time and kind words to your partner'],
      ['வீட்டைச் சுத்தமாகவும் அழகாகவும் வைத்திருங்கள்', 'Keep your home clean and pleasant'],
      ['கலை, இசை போன்ற திறன்களை வளர்த்துக்கொள்ளுங்கள்', 'Nurture art, music and creative skills'],
      ['வெள்ளிக்கிழமை லட்சுமி வழிபாடு செய்யுங்கள்', 'Pray to Lakshmi on Fridays'],
    ],
    donts: [
      ['பெண்களை/துணையை அவமதிக்க வேண்டாம்', 'Never disrespect women or your partner'],
      ['கடன் வாங்கி ஆடம்பரப் பொருள் வாங்க வேண்டாம்', 'Do not borrow for luxuries'],
      ['முறையற்ற உறவுகளைத் தவிர்க்கவும்', 'Avoid improper relationships'],
      ['அதிக இனிப்பு, ஆடம்பர வாழ்க்கையில் மூழ்க வேண்டாம்', 'Do not drown in indulgence'],
    ],
    remedy: [
      ['வெள்ளிக்கிழமை மகாலட்சுமி / அம்மன் கோவிலில் வழிபாடு', 'Worship Lakshmi / Amman on Fridays'],
      ['வெள்ளை மலர், பால் சாதம் தானம்', 'Offer white flowers; donate milk-rice'],
      ['சுமங்கலிகளுக்கு மஞ்சள்-குங்குமம் வழங்குதல்', 'Give turmeric and kumkum to married women'],
    ],
  },
  Sa: {
    id: 'Sa',
    nick: ['கர்மகாரகன் · நீதிமான்', 'Karma · the Judge'],
    who: [
      'சனி நம் செயல்களுக்கு ஏற்ப பலன் தருபவர் — "நீதிமான்". தாமதம், உழைப்பு, பொறுப்பு, ஒழுக்கம், ஆயுள் ஆகியவற்றைக் குறிக்கிறார். சனி தண்டனை அல்ல; பாடம் கற்றுத்தருபவர். உழைப்பவர், நேர்மையானவர், ஏழைகளுக்கு உதவுபவருக்கு இவர் பெரும் வெற்றி தருவார்.',
      'Saturn gives results in line with your actions — the judge. He represents delay, hard work, duty, discipline and longevity. He is a teacher, not a punisher: the honest, hardworking and those who help the poor are rewarded greatly.',
    ],
    rules: ['உழைப்பு · கர்மம் · தாமதம் · ஆயுள் · ஊழியர்', 'Karma · labour · delay · longevity · workers'],
    day: ['சனிக்கிழமை', 'Saturday'],
    deity: ['சனீஸ்வரர் · ஆஞ்சநேயர் · பெருமாள்', 'Saneeswara · Hanuman · Perumal'],
    color: ['கருப்பு · நீலம்', 'Black · blue'],
    grain: ['எள்', 'Sesame'],
    gem: ['நீலம்', 'Blue sapphire'],
    years: 19,
    sub: ['உழைப்பு, பொறுப்பு, தாமதம், நிதானமான வளர்ச்சி', 'Hard work, responsibility, delays and slow, steady growth'],
    strong: ['கடின உழைப்புக்குத் தகுந்த நிலையான முன்னேற்றம், தொழில் பொறுப்பு, சொத்து, நீண்ட கால வெற்றி.', 'Steady progress for hard work, career responsibility, property and lasting success.'],
    weak: ['தாமதம், சோர்வு, மூட்டு/எலும்பு வலி, தனிமை, பொறுப்புச் சுமை, தொழிலில் தடை.', 'Delays, fatigue, joint/bone pain, loneliness, heavy duties, career obstacles.'],
    dos: [
      ['நேரம் தவறாமல், ஒழுக்கமாக உழையுங்கள்; பொறுமை காக்கவும்', 'Be punctual, disciplined and patient'],
      ['தொழிலாளர்கள், ஏழைகள், முதியவர்களுக்கு உதவுங்கள்', 'Help workers, the poor and the elderly'],
      ['சனிக்கிழமை விரதம் / எள் தீபம் ஏற்றுங்கள்', 'Observe Saturday fast / light an til-oil lamp'],
      ['உடல் ஓய்வு, எலும்பு-மூட்டு பராமரிப்பு', 'Rest properly; care for bones and joints'],
    ],
    donts: [
      ['பிறரை ஏமாற்றுவது, ஊழியர்களை வஞ்சிப்பது கூடாது', 'Never cheat others or exploit workers'],
      ['சோம்பல், தாமதம், கடமையைத் தள்ளிப்போடுதல் வேண்டாம்', 'No laziness or putting off duties'],
      ['மது, புகை, தவறான பழக்கங்களைத் தவிர்க்கவும்', 'Avoid alcohol, smoking and bad habits'],
      ['குறுக்கு வழியில் பணம் சேர்க்க முயலாதீர்கள்', 'Do not chase shortcuts to money'],
    ],
    remedy: [
      ['சனிக்கிழமை ஆஞ்சநேயர் / சனீஸ்வரர் கோவிலில் எள் தீபம்', 'Til-oil lamp at a Hanuman / Saneeswara temple on Saturdays'],
      ['காகத்துக்கு எள் சாதம் வைத்தல்', 'Feed crows sesame rice'],
      ['உழைப்பாளிகளுக்கு உணவு/ஆடை தானம்', 'Give food or clothes to labourers'],
    ],
  },
  Ra: {
    id: 'Ra',
    nick: ['நிழல் கிரகம் · திடீர் மாற்றம்', 'Shadow planet · sudden change'],
    who: [
      'ராகு ஒரு நிழல் கிரகம் (உடல் இல்லாதது; சந்திர-சூரிய பாதை சந்திக்கும் கணிதப் புள்ளி). ஆசை, வெளிநாடு, தொழில்நுட்பம், திடீர் உயர்வு-தாழ்வு, மாயை, ஆவேசம் ஆகியவற்றைக் குறிக்கிறது. இது நல்ல இடத்தில் இருந்தால் திடீர் புகழ், வெளிநாட்டு வாய்ப்பு தரும்; கெட்ட இடத்தில் குழப்பம், பயம், ஏமாற்றம் தரும்.',
      'Rahu is a shadow planet (a mathematical point where the Moon’s path crosses the Sun’s). It stands for desire, foreign lands, technology, sudden rise and fall, illusion and obsession. Well placed it gives sudden fame and foreign chances; poorly placed it brings confusion, fear and deceit.',
    ],
    rules: ['வெளிநாடு · தொழில்நுட்பம் · திடீர் மாற்றம் · ஆசை · மாயை', 'Foreign · technology · sudden change · desire · illusion'],
    day: ['சனி · செவ்வாய் (ராகு காலம் தினமும்)', 'Saturday · Tuesday (Rahu Kalam daily)'],
    deity: ['துர்க்கை · நாகர்', 'Durga · Nagar'],
    color: ['கருநீலம்', 'Dark blue'],
    grain: ['உளுந்து', 'Black gram'],
    gem: ['கோமேதகம்', 'Hessonite'],
    years: 18,
    sub: ['திடீர் மாற்றம், வெளிநாடு/தொழில்நுட்ப வாய்ப்பு, குழப்பம் ஆகியவை', 'Sudden changes, foreign/tech chances and some confusion'],
    strong: ['வெளிநாட்டு வாய்ப்பு, தொழில்நுட்பத்தில் உயர்வு, திடீர் புகழ், எதிர்பாராத லாபம்.', 'Foreign opportunities, rise in tech, sudden fame and unexpected gains.'],
    weak: ['மனக்குழப்பம், பயம், ஏமாற்றம், போதை/தவறான பழக்கம், தோல்வி பயம், திடீர் இழப்பு.', 'Confusion, fear, being cheated, addictions, sudden losses.'],
    dos: [
      ['எந்த முடிவுக்கும் முன் சிந்தித்து, நம்பகமானவரிடம் ஆலோசனை பெறுங்கள்', 'Pause and take trusted advice before deciding'],
      ['புதிய தொழில்நுட்பம், வெளிநாட்டு வாய்ப்புகளைப் பயன்படுத்துங்கள்', 'Use new technology and foreign openings'],
      ['தினமும் தியானம் / துர்க்கை வழிபாடு; மனம் தெளிவாகும்', 'Daily meditation / Durga prayer for a clear mind'],
      ['ராகு காலத்தில் முக்கிய தொடக்கங்களைத் தவிர்த்து, நல்ல நேரம் பாருங்கள்', 'Skip key starts in Rahu Kalam; choose a good time'],
    ],
    donts: [
      ['குறுக்கு வழி, "ஒரே இரவில் பணக்காரர்" திட்டங்களை நம்ப வேண்டாம்', 'Do not trust get-rich-quick schemes'],
      ['மது, போதை, சூதாட்டத்தைத் தவிர்க்கவும்', 'Avoid alcohol, drugs and gambling'],
      ['பொய், ஏமாற்று, சட்டவிரோத செயல்கள் வேண்டாம்', 'No lies, cheating or illegal acts'],
      ['அறிமுகமில்லாதவர்களை நம்பி பணம்/ஆவணங்களை ஒப்படைக்காதீர்கள்', 'Never hand money or papers to strangers'],
      ['பாம்பு, நாகங்களைத் துன்புறுத்தாதீர்கள்', 'Do not harm snakes'],
    ],
    remedy: [
      ['செவ்வாய் / வெள்ளி ராகு காலத்தில் துர்க்கைக்கு எலுமிச்சை விளக்கு', 'Lemon-lamp for Durga in Rahu Kalam on Tuesday/Friday'],
      ['நாகர் சன்னிதியில் பால், மஞ்சள் அர்ப்பணம்', 'Offer milk and turmeric at a Nagar shrine'],
      ['உளுந்து தானம்; தூய்மைப் பணியாளர்களுக்கு உதவி', 'Donate black gram; help sanitation workers'],
    ],
  },
  Ke: {
    id: 'Ke',
    nick: ['ஞானகாரகன் · மோட்சகாரகன்', 'Wisdom · Liberation'],
    who: [
      'கேது ராகுவைப் போன்ற மற்றொரு நிழல் கிரகம். பற்றின்மை, ஆன்மிகம், ஞானம், முன்ஜென்ம கர்மம், திடீர் பிரிவு ஆகியவற்றைக் குறிக்கும். உலக ஆசைகளில் ஆர்வம் குறைத்து, உள்ளே திரும்ப வைக்கும்.',
      'Ketu is the other shadow planet. It stands for detachment, spirituality, wisdom, past-life karma and sudden separation. It loosens worldly desire and turns you inward.',
    ],
    rules: ['ஆன்மிகம் · பற்றின்மை · ஞானம் · பிரிவு · முன்ஜென்மம்', 'Spirituality · detachment · wisdom · separation · past karma'],
    day: ['செவ்வாய் · சனி', 'Tuesday · Saturday'],
    deity: ['விநாயகர்', 'Lord Ganesha'],
    color: ['சாம்பல் · பல நிறம்', 'Grey · multicolour'],
    grain: ['கொள்ளு', 'Horse gram'],
    gem: ['வைடூரியம்', 'Cat’s eye'],
    years: 7,
    sub: ['ஆன்மிக நாட்டம், பற்றின்மை, திடீர் மாற்றம், தனிமை', 'Spiritual interest, detachment, sudden turns and solitude'],
    strong: ['ஆன்மிக வளர்ச்சி, ஆழ்ந்த ஞானம், ஆராய்ச்சி/மருத்துவ/ஜோதிடத்தில் திறமை, தடைகள் திடீரென விலகல்.', 'Spiritual growth, deep insight, success in research/healing, sudden removal of obstacles.'],
    weak: ['ஊக்கமின்மை, தனிமை, திடீர் பிரிவு, காரணமில்லாத பயம், உடல் சோர்வு.', 'Lack of motivation, loneliness, sudden separations, vague fears, fatigue.'],
    dos: [
      ['தியானம், மௌனம், ஆன்மிக நூல் வாசிப்பு', 'Meditation, silence, spiritual reading'],
      ['கோவில், ஆசிரமம் சென்று மன அமைதி தேடுங்கள்', 'Visit temples and find calm'],
      ['விநாயகரை வழிபட்டு தடைகளை நீக்கிக்கொள்ளுங்கள்', 'Pray to Ganesha to clear obstacles'],
      ['நாய்களுக்கு உணவளிக்கவும்; தானம் செய்யவும்', 'Feed dogs; give in charity'],
    ],
    donts: [
      ['உறவுகளிலிருந்து முழுவதுமாக விலகிவிட வேண்டாம்', 'Do not cut yourself off from family'],
      ['அவசரப்பட்டு வேலை/உறவை விட்டு விலக வேண்டாம்', 'Do not quit jobs or relationships on impulse'],
      ['மூடநம்பிக்கை, பயமுறுத்தும் சடங்குகளில் சிக்காதீர்கள்', 'Avoid superstition and fear-based rituals'],
      ['நாய்களைத் துன்புறுத்த வேண்டாம்', 'Do not harm dogs'],
    ],
    remedy: [
      ['செவ்வாய்/சனிக்கிழமை விநாயகர் வழிபாடு; அருகம்புல் மாலை', 'Ganesha worship with durva grass on Tue/Sat'],
      ['கேது ஸ்தலம் (கீழ்ப்பெரும்பள்ளம்) தரிசனம்', 'Visit a Ketu temple (Keezhperumpallam)'],
      ['கொள்ளு, போர்வை தானம்', 'Donate horse gram or blankets'],
    ],
  },
};

/** 12 houses in plain words: what each part of life is called in a chart. */
export const HOUSE_AREA: Pair[] = [
  ['உடல், ஆளுமை, தன்னம்பிக்கை', 'body, personality, self'],
  ['குடும்பம், பணம், பேச்சு', 'family, money, speech'],
  ['முயற்சி, தைரியம், சகோதரர்', 'effort, courage, siblings'],
  ['தாய், வீடு, வாகனம், மன அமைதி', 'mother, home, vehicles, peace of mind'],
  ['குழந்தைகள், கல்வி, பூர்வ புண்ணியம்', 'children, learning, past merit'],
  ['கடன், நோய், எதிரி, சேவை', 'debts, illness, enemies, service'],
  ['திருமணம், கூட்டாளி, தொழில் உறவு', 'marriage, partners, business ties'],
  ['திடீர் மாற்றம், மறைபொருள், ஆயுள்', 'sudden change, hidden matters, longevity'],
  ['பாக்கியம், தந்தை, உயர்கல்வி', 'fortune, father, higher learning'],
  ['தொழில், புகழ், பதவி', 'career, status, reputation'],
  ['லாபம், நண்பர்கள், ஆசை நிறைவேறல்', 'gains, friends, fulfilment of wishes'],
  ['செலவு, தூக்கம், வெளிநாடு, ஆன்மிகம்', 'expenses, sleep, foreign, spirituality'],
];

export interface Term {
  ta: string;
  en: string;
  bodyTa: string;
  bodyEn: string;
}

/** Glossary for someone who has never studied astrology. */
export const TERMS: Term[] = [
  {
    ta: 'தசை (மகா தசை)',
    en: 'Dasha',
    bodyTa:
      'நம் வாழ்க்கையை 120 ஆண்டு சுழற்சியில் ஒன்பது கிரகங்கள் மாறி மாறி ஆளுகின்றன — இதுவே விம்சோத்தரி தசை. பிறந்த நட்சத்திரத்தின் அதிபதியிலிருந்து தொடங்கும். எந்தக் கிரகத்தின் தசை நடக்கிறதோ, அந்தக் காலத்தில் அந்தக் கிரகம் குறிக்கும் விஷயங்கள் வாழ்க்கையில் முன்னிலை பெறும்.',
    bodyEn:
      'Nine planets take turns ruling your life in a 120-year cycle (Vimshottari). It starts from the lord of your birth star. Whichever planet’s dasha is running, the matters it stands for take centre stage in that period.',
  },
  {
    ta: 'புக்தி (அந்தரம்)',
    en: 'Bhukti',
    bodyTa: 'ஒவ்வொரு தசையும் ஒன்பது உட்காலங்களாகப் பிரியும். அவை புக்தி எனப்படும். தசை பெரிய பருவம் என்றால், புக்தி அதற்குள் வரும் சிறிய பருவம். பலன்கள் தசை நாதன் + புக்தி நாதன் இருவரின் கலவையாக இருக்கும்.',
    bodyEn: 'Each dasha splits into nine sub-periods called bhuktis. The dasha is the main season; the bhukti is the smaller season inside it. Results are a blend of the two planets.',
  },
  {
    ta: 'லக்னம்',
    en: 'Lagna (Ascendant)',
    bodyTa: 'நீங்கள் பிறந்த நேரத்தில் கிழக்கு வானில் உதித்துக்கொண்டிருந்த ராசி. இதுவே ஜாதகத்தின் தொடக்கம்; உங்கள் உடல், குணம், வாழ்க்கைப் பாதையைக் காட்டும். பிறந்த நேரம் மாறினால் லக்னம் மாறும் — அதனால் சரியான நேரம் முக்கியம்.',
    bodyEn: 'The sign rising on the eastern horizon at your birth. It is the start of the chart and shows body, character and life path. Because it changes every ~2 hours, an accurate birth time matters.',
  },
  {
    ta: 'ராசி',
    en: 'Rasi (Moon sign)',
    bodyTa: 'பிறந்த நேரத்தில் சந்திரன் இருந்த ராசி. தமிழ் மரபில் தினசரி பலன், சனிப்பெயர்ச்சி, குருப்பெயர்ச்சி ஆகியவை ராசியை வைத்தே பார்க்கப்படும்.',
    bodyEn: 'The sign the Moon was in at birth. In the Tamil tradition daily results and Saturn/Jupiter transits are read from the Rasi.',
  },
  {
    ta: 'நட்சத்திரம்',
    en: 'Nakshatra (Birth star)',
    bodyTa: 'வானத்தை 27 பகுதிகளாகப் பிரித்து அவற்றுக்கு அசுவினி முதல் ரேவதி வரை பெயர். பிறக்கும் போது சந்திரன் இருந்த நட்சத்திரமே உங்கள் ஜென்ம நட்சத்திரம்; தசை இதிலிருந்தே தொடங்கும். ஒவ்வொன்றும் 4 பாதங்கள்.',
    bodyEn: 'The sky is split into 27 stars from Ashwini to Revati. The star the Moon occupied at birth is your birth star; your dasha starts from it. Each has 4 padas.',
  },
  {
    ta: 'ஏழரைச் சனி',
    en: 'Sade Sati',
    bodyTa:
      'சனி உங்கள் ராசிக்கு 12, 1, 2-ம் இடங்களில் பெயர்ந்து செல்லும் சுமார் ஏழரை ஆண்டுகள். பொறுப்பு, செலவு, தாமதம் கூடி மனம் சோதிக்கப்படும் காலம் என்றாலும், இது வாழ்க்கைப் பாடம் தரும் காலம்; நேர்மையாக உழைப்பவருக்கு பின்னர் நிலையான முன்னேற்றம் தரும். 8-ம் இடம் அஷ்டமச் சனி; 4-ம் இடம் அர்த்தாஷ்டமச் சனி.',
    bodyEn:
      'The roughly 7½ years Saturn spends in the 12th, 1st and 2nd signs from your Moon sign. It brings responsibility, expenses and delay, but it is a teaching period that rewards honest effort with lasting progress. Saturn in the 8th is Ashtama Sani; in the 4th, Ardhashtama Sani.',
  },
  {
    ta: 'சுபர் & பாபர்',
    en: 'Benefics & malefics',
    bodyTa: 'குரு, சுக்கிரன், வளர்பிறை சந்திரன், புதன் ஆகியவை சுபக் கிரகங்கள்; சூரியன், செவ்வாய், சனி, ராகு, கேது பாபக் கிரகங்கள். "பாபர்" என்றால் கெட்டவர் அல்ல — கடுமையான பாடம் தருபவர்கள். இடம், பலத்தைப் பொறுத்து இரு வகையும் நன்மை தரும்.',
    bodyEn: 'Jupiter, Venus, the waxing Moon and Mercury are benefics; Sun, Mars, Saturn, Rahu and Ketu are malefics. "Malefic" does not mean evil — they teach harder lessons. Well placed, either kind can help.',
  },
  {
    ta: 'உச்சம், நீசம், ஆட்சி',
    en: 'Exalted, debilitated, own sign',
    bodyTa: 'ஒரு கிரகம் தன் வீட்டில் (ஆட்சி) அல்லது உச்ச ராசியில் இருந்தால் பலம் பெற்று நல்ல பலன் தரும். நீச ராசியில் பலவீனப்படும். நீசமாக இருந்தாலும் மற்ற அமைப்புகளால் (நீச பங்கம்) நன்மையாக மாறலாம்.',
    bodyEn: 'A planet in its own sign or exaltation sign is strong and gives good results; in its debilitation sign it is weak. Debilitation can still be cancelled by other factors (Neecha Bhanga).',
  },
  {
    ta: 'வக்ரம் & அஸ்தமனம்',
    en: 'Retrograde & combust',
    bodyTa: 'வக்ரம் — கிரகம் பூமியிலிருந்து பார்க்கும் போது பின்னோக்கிச் செல்வது போல் தோன்றுவது; பலன்கள் உள்முகமாகவும் தாமதமாகவும் வரும். அஸ்தமனம் — சூரியனுக்கு மிக அருகில் வந்து ஒளி மங்குவது; அந்தக் கிரகத்தின் பலம் குறையும்.',
    bodyEn: 'Retrograde: a planet appears to move backward; results turn inward and arrive late. Combust: a planet too close to the Sun loses brightness and strength.',
  },
  {
    ta: 'ராகு காலம் · எமகண்டம் · குளிகை',
    en: 'Rahu Kalam, Yamagandam, Gulikai',
    bodyTa: 'தினமும் வரும் சுமார் 90 நிமிட சிறு காலங்கள். ராகு காலத்தில் புதிய நல்ல காரியம் தொடங்குவதைத் தவிர்ப்பர். எமகண்டம் பயணம்/தொடக்கத்துக்கு உகந்ததல்ல; குளிகை நேரத்தில் செய்தது மீண்டும் மீண்டும் நடக்கும் என்பதால் நல்லதைச் செய்வர். நேரம் ஒவ்வொரு நாளும் மாறும் (பஞ்சாங்கத்தில் காணலாம்).',
    bodyEn: 'Short daily windows of about 90 minutes. People avoid starting auspicious work in Rahu Kalam and Yamagandam; in Gulikai, whatever is done tends to repeat, so only good things are started. Times change daily (see the Almanac).',
  },
  {
    ta: 'கோசாரம் (பெயர்ச்சி)',
    en: 'Gochara (transit)',
    bodyTa: 'ஜாதகம் பிறந்த நேரத்து வான நிலை. கோசாரம் என்பது இப்போது கிரகங்கள் வானில் சஞ்சரிக்கும் நிலை. கோசாரத்தை உங்கள் ராசியிலிருந்து எண்ணிப் பார்ப்பர். தசா-புக்தி நீண்டகாலப் போக்கையும், கோசாரம் அந்த நேரத்து நிலையையும் காட்டும்; இரண்டையும் சேர்த்துப் பார்ப்பதே சரி.',
    bodyEn: 'Your birth chart is the sky at birth; gochara is where the planets are moving now, counted from your Moon sign. Dasha-bhukti shows the long trend and gochara the current mood — read both together.',
  },
  {
    ta: 'கிரகப் பெயர்ச்சி எவ்வளவு காலம்?',
    en: 'How long each planet stays in a sign',
    bodyTa: 'சனி சுமார் 2½ ஆண்டு (முழுச் சுற்று ~29½ ஆண்டு), குரு சுமார் 1 ஆண்டு, ராகு-கேது சுமார் 1½ ஆண்டு (எப்போதும் பின்னோக்கி), செவ்வாய் சுமார் 1½ மாதம், சூரியன் 1 மாதம், சந்திரன் சுமார் 2¼ நாள். புதன், சுக்கிரன் சூரியனுக்கு அருகிலேயே இருப்பதால் தோராயமாக ஒரு மாதம் முதல் ஒரு வருடம் வரை மாறுபடும்.',
    bodyEn: 'Saturn about 2½ years (a full cycle ~29½ years), Jupiter about 1 year, Rahu and Ketu about 1½ years (always backward), Mars about 1½ months, Sun 1 month, Moon about 2¼ days. Mercury and Venus stay near the Sun, so their stays vary.',
  },
  {
    ta: 'பாவம் (வீடு)',
    en: 'Bhava (house)',
    bodyTa: 'ஜாதகம் 12 பாவங்களாகப் பிரிக்கப்படும். 1-ம் பாவம் உடல்; 2 குடும்பம்/பணம்; 3 முயற்சி; 4 தாய்/வீடு; 5 குழந்தை/கல்வி; 6 கடன்/நோய்; 7 திருமணம்; 8 திடீர் மாற்றம்; 9 பாக்கியம்; 10 தொழில்; 11 லாபம்; 12 செலவு/தூக்கம். ஒரு கிரகம் எந்தப் பாவத்தில் உள்ளதோ, அந்தத் துறையில் அதன் பலன் காணப்படும்.',
    bodyEn: 'The chart has 12 houses: 1 body, 2 family/money, 3 effort, 4 mother/home, 5 children/learning, 6 debts/illness, 7 marriage, 8 sudden change, 9 fortune, 10 career, 11 gains, 12 expenses/sleep. A planet shows its results in the area of the house it sits in.',
  },
  {
    ta: 'திருக்கணிதம் & வாக்கியம்',
    en: 'Thirukanitha vs Vakya',
    bodyTa: 'திருக்கணிதம் கிரகங்களின் உண்மையான வானியல் நிலையைக் கணக்கிடும் முறை. வாக்கியம் பழைய நூல் வாக்கியங்களை அடிப்படையாகக் கொண்டது; இதனால் பெயர்ச்சி தேதிகள், திதி-நட்சத்திர நேரங்கள் சற்று மாறுபடலாம். இந்த ஆப் திருக்கணித முறையில் கணக்கிடுகிறது.',
    bodyEn: 'Thirukanitha computes the true astronomical positions; Vakya follows older textual formulas, so transit dates and tithi/star timings can differ slightly. This app uses Thirukanitha.',
  },
  {
    ta: 'ரத்தினம் அணிவது',
    en: 'Wearing gemstones',
    bodyTa: 'ரத்தினம் அணிவது கட்டாயம் அல்ல. அது தவறான கிரகத்துக்கு அணிந்தால் பலன் மாறக்கூடும் என்பதால் அனுபவமுள்ள ஜோதிடரின் முழு ஜாதக ஆலோசனை இன்றி வாங்க வேண்டாம். வழிபாடு, தானம், ஒழுக்கம் ஆகியவையே பாதுகாப்பான முதல் படி.',
    bodyEn: 'Gemstones are never compulsory, and a wrong stone can work against you — do not buy one without a full-chart opinion from an experienced astrologer. Prayer, charity and discipline are the safe first steps.',
  },
  {
    ta: 'பரிகாரம்',
    en: 'Parihara (remedies)',
    bodyTa: 'ஜோதிடத்தில் பரிகாரம் என்பது கடினமான காலத்தில் மனபலமும் நல்ல பழக்கமும் தரும் வழிபாடு, தானம், ஒழுக்கம் ஆகியவை. அது பயமுறுத்தும் சடங்கு அல்ல. எளிய வழிபாடு, உதவி செய்தல், ஒழுங்கான வாழ்க்கை — இவையே சிறந்த பரிகாரம். விலை உயர்ந்த கல் அல்லது பணம் கேட்கும் எவரையும் எச்சரிக்கையுடன் அணுகுங்கள்.',
    bodyEn: 'A parihara is worship, charity and discipline that give strength and good habits in hard times — not a fear ritual. Simple prayer, helping others and an orderly life are the best remedies. Be wary of anyone who asks for costly stones or money.',
  },
  {
    ta: 'ஜோதிடத்தை எப்படிப் பார்ப்பது',
    en: 'How to read astrology wisely',
    bodyTa: 'ஜோதிடம் வழிகாட்டி மட்டுமே; விதி அல்ல. உழைப்பு, முடிவு எடுக்கும் திறன், மருத்துவம், சட்டம் ஆகியவற்றுக்கு மாற்று அல்ல. நல்ல காலத்தில் முயற்சியை அதிகரிக்கவும், கடினமான காலத்தில் எச்சரிக்கையுடனும் பொறுமையுடனும் செயல்படவும் இதைப் பயன்படுத்துங்கள்.',
    bodyEn: 'Astrology is a guide, not fate, and no substitute for effort, judgement, medicine or legal advice. Use it to push harder in good periods and be careful and patient in tough ones.',
  },
];

export const SADE_SATI_RULES: { dos: Pair[]; donts: Pair[] } = {
  dos: [
    ['சனிக்கிழமை எள் தீபம் / ஆஞ்சநேயர் வழிபாடு', 'Til-oil lamp / Hanuman prayer on Saturdays'],
    ['கடன், செலவைத் திட்டமிட்டு கட்டுப்படுத்துங்கள்', 'Plan and control debts and expenses'],
    ['முதியவர்கள், தொழிலாளர்களுக்கு உதவுங்கள்', 'Help the elderly and workers'],
    ['ஆரோக்கிய பரிசோதனைகளை நேரத்தில் செய்யுங்கள்', 'Do health check-ups on time'],
  ],
  donts: [
    ['பெரிய ஆபத்தான முதலீடு, ஜாமீன் கையெழுத்து வேண்டாம்', 'No risky investments or loan guarantees'],
    ['அவசரமாக வேலை/தொழில் மாற்றம் வேண்டாம்', 'No impulsive job or business change'],
    ['பிறரை ஏமாற்றுதல், பொய், மது தவிர்க்கவும்', 'Avoid cheating, lies and alcohol'],
  ],
};
