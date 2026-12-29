import type { AiFocus } from '../../vedic/exportText';

export interface ReadingSection {
  id: string;
  en: string;
  ta: string;
  scope: string;
}
const section = (id: string, en: string, ta: string, scope: string): ReadingSection => ({ id, en, ta, scope });

/** A compact, localised plan for the comprehensive reading only. Labels come from the app, not the model. */
export const READING_SECTIONS: Record<AiFocus, ReadingSection[]> = {
  general: [
    section('temperament', 'Temperament & choices', 'குணமும் முடிவுகளும்', 'Temperament, decisions and values'),
    section('strengths', 'Strengths & obstacles', 'திறன்களும் தடைகளும்', 'Enduring strengths and recurring challenges'),
    section('relationships', 'Personal life', 'தனிப்பட்ட வாழ்க்கை', 'Social ties, responsibilities and boundaries'),
    section('growth', 'Growth & preparation', 'வளர்ச்சியும் தயாரிப்பும்', 'Current pressures, opportunities and practical habits'),
  ],
  career: [
    section('industries', 'Suitable work & industries', 'பொருத்தமான வேலைத் துறைகள்', 'Natural talents, suitable tasks and industries, government versus private work'),
    section('workstyle', 'Employment or business', 'வேலையா சொந்தத் தொழிலா', 'Employment, entrepreneurship and freelancing without forced ranking'),
    section('growth', 'Progress & role changes', 'முன்னேற்றமும் வேலை மாற்றமும்', 'Leadership, growth, recognition, role transitions and overseas opportunities'),
    section('workplace', 'Work relationships', 'பணியிட உறவுகள்', 'Teamwork, managers, feedback, friction and independence'),
    section('skills', 'Skills & next steps', 'திறன்களும் அடுத்த படிகளும்', 'Skill gaps and practical preparation'),
  ],
  business: [
    section('fit', 'Business fit', 'தொழில் பொருத்தம்', 'Salaried versus own business, suitable industries and skills'),
    section('customers', 'Customers & operations', 'வாடிக்கையாளர்களும் நிர்வாகமும்', 'Initiative, sales, customer relationships and repeat work'),
    section('partnership', 'Partners & responsibilities', 'கூட்டாளிகளும் பொறுப்புகளும்', 'Working alone, partnerships and delegation'),
    section('readiness', 'Readiness & precautions', 'தயாரிப்பும் முன்னெச்சரிக்கையும்', 'Low-cost pilot, cash-flow checks, practical limits without forecasts'),
  ],
  finance: [
    section('income', 'Income opportunities', 'வருமான வாய்ப்புகள்', 'Work, business and income stability without guaranteed sums'),
    section('savings', 'Savings & spending', 'சேமிப்பும் செலவுகளும்', 'Budgeting, accumulation and irregular spending'),
    section('debt', 'Debt & obligations', 'கடனும் பொறுப்புகளும்', 'Shared financial obligations and financial challenges'),
    section('assets', 'Property & preparation', 'சொத்தும் தயாரிப்பும்', 'Property planning and protecting reserves without investment instructions'),
  ],
  marriage: [
    section('marriage_type', 'Marriage path & family', 'திருமண வாய்ப்பும் குடும்பமும்', 'Love versus arranged tendencies, family involvement without certainty'),
    section('spouse', 'Potential partner qualities', 'வாழ்க்கைத்துணையின் குணங்கள்', 'Possible complementary personality and values, not identity or background'),
    section('romance', 'Romance & emotional connection', 'காதலும் மன ஒற்றுமையும்', 'Affection, emotional compatibility, communication and trust without assumed history'),
    section('intimacy', 'Mutual comfort & intimacy', 'பரஸ்பர நெருக்கமும் புரிதலும்', 'Non-graphic adult intimacy, consent, boundaries and shared expectations; no sexual behaviour predictions'),
    section('family', 'Family & financial expectations', 'குடும்பமும் பொருளாதாரப் புரிதலும்', 'Family after marriage, shared resources, responsibilities and pre-marriage conversations'),
    section('stability', 'Stability & challenges', 'உறவின் நிலைத்தன்மையும் சவால்களும்', 'Delays, active traditional obstacles, mitigating factors and conflict repair; no guaranteed outcomes'),
    section('preparation', 'Practical preparation', 'நடைமுறை முன்னேற்பாடுகள்', 'Important discussions, practical precautions and optional listed practices'),
  ],
  children: [
    section('parenting', 'Parenting approach', 'பெற்றோர் அணுகுமுறை', 'Age-appropriate caregiving and encouragement without assuming children'),
    section('communication', 'Communication & patience', 'தொடர்பும் பொறுமையும்', 'Learning differences, boundaries and patience'),
    section('support', 'Shared responsibilities', 'பகிர்ந்த பொறுப்புகள்', 'Family support and realistic routines; no fertility, numbers or child predictions'),
  ],
  family: [
    section('parents', 'Parents & generations', 'பெற்றோரும் தலைமுறைகளும்', 'Father, mother and intergenerational relationships without assumptions'),
    section('siblings', 'Siblings & social ties', 'உடன்பிறப்புகளும் சமூக உறவுகளும்', 'Sibling communication, personal independence and social life'),
    section('responsibilities', 'Shared responsibilities', 'குடும்பப் பொறுப்புகள்', 'Care, resources and unequal workloads'),
    section('boundaries', 'Harmony & boundaries', 'ஒற்றுமையும் எல்லைகளும்', 'Conflict prevention and personal development'),
  ],
  health: [
    section('sleep', 'Rest & routine', 'தூக்கமும் தினசரி பழக்கமும்', 'General sleep and routine guidance only'),
    section('food', 'Food & movement', 'உணவும் உடல் இயக்கமும்', 'Regular meals and practical movement, no diagnosis'),
    section('stress', 'Stress & preventive care', 'மன அழுத்தமும் உடல்நலப் பராமரிப்பும்', 'Stress habits and professional assessment for symptoms, not chart-based risks'),
  ],
  education: [
    section('learning', 'Learning strengths', 'கற்றல் திறன்கள்', 'Comprehension, recall and helpful study methods'),
    section('subjects', 'Suitable areas of study', 'பொருத்தமான படிப்புத் துறைகள்', 'Technical, creative and practical disciplines'),
    section('higher', 'Higher study & credentials', 'உயர்கல்வியும் சான்றிதழ்களும்', 'Research, certifications and higher education without guaranteed admissions'),
    section('practice', 'Study challenges & preparation', 'படிப்புச் சவால்களும் தயாரிப்பும்', 'Concentration, revision, mentoring and small projects'),
  ],
  property: [
    section('home', 'Home & relocation', 'வீடும் இடமாற்றமும்', 'Comfort, staying, renting and relocation'),
    section('assets', 'Land & vehicles', 'நிலமும் வாகனமும்', 'Property and vehicle interests, readiness without guaranteed ownership'),
    section('care', 'Upkeep & checks', 'பராமரிப்பும் சரிபார்ப்பும்', 'Costs, documents and support without predicting losses'),
  ],
  foreign: [
    section('purpose', 'Travel, work & study', 'பயணமும் வேலையும் படிப்பும்', 'Short trips, study and overseas work'),
    section('settle', 'Relocation & home ties', 'குடியேற்றமும் சொந்த ஊர் தொடர்பும்', 'Adjustment, partnership and family ties without guessing visas or countries'),
    section('prepare', 'Preparing for a move', 'இடமாற்றத்திற்கான தயாரிப்பு', 'Language, costs, support network and practical preparations'),
  ],
  legal: [
    section('friction', 'Sources of disagreement', 'கருத்து வேறுபாட்டின் காரணங்கள்', 'Communication and sources of friction without asserting enemies'),
    section('obligations', 'Shared obligations', 'பகிர்ந்த பொறுப்புகள்', 'Strain, boundaries and prolonged demands'),
    section('resolution', 'Practical resolution', 'நடைமுறை தீர்வு', 'Clarification in writing, mediator or qualified adviser, no legal outcome'),
  ],
  spiritual: [
    section('temperament', 'Spiritual temperament', 'ஆன்மீக மனப்பான்மை', 'Reflection, service, knowledge, devotion'),
    section('practice', 'Daily practices', 'தினசரி பழக்கங்கள்', 'Optional traditional practices from supplied data without promises'),
    section('growth', 'Growth & balance', 'வளர்ச்சியும் சமநிலையும்', 'Learning, values, pressure and consistency'),
  ],
  timing: [
    section('priorities', 'Current priorities', 'தற்போதைய முன்னுரிமைகள்', 'Life areas with current activity, supporting and conflicting tendencies'),
    section('opportunities', 'Opportunities & challenges', 'வாய்ப்புகளும் சவால்களும்', 'Short versus longer patterns without unsupported dates'),
    section('prepare', 'Preparation', 'தயாரிப்பு', 'Practical preparation and contingency plans; dates only in timing field'),
  ],
};

export function readingSectionsFor(context: string, initial: boolean): ReadingSection[] {
  if (/^# VEDIC READING — /m.test(context)) return [];
  const multiple = /^@reading-topics ([a-z ]+)$/m.exec(context);
  if (multiple) {
    const labels: Record<AiFocus, [string, string]> = {
      general: ['Overall', 'பொது பலன்'], career: ['Career', 'தொழில்'], business: ['Business', 'வியாபாரம்'],
      finance: ['Finance', 'பணம்'], marriage: ['Marriage', 'திருமணம்'], children: ['Parenting', 'பெற்றோர் பங்கு'],
      family: ['Family', 'குடும்பம்'], health: ['Wellbeing', 'நல்வாழ்வு'], education: ['Education', 'கல்வி'],
      property: ['Property', 'சொத்து'], foreign: ['Foreign travel', 'வெளிநாடு'], legal: ['Disputes', 'கருத்து வேறுபாடுகள்'],
      spiritual: ['Spiritual life', 'ஆன்மீகம்'], timing: ['Upcoming periods', 'வரும் காலம்'],
    };
    return [...new Set(multiple[1].trim().split(/ +/))].filter(id => Object.prototype.hasOwnProperty.call(labels, id)).map(id => {
      const [en, ta] = labels[id as AiFocus];
      return section(id, en, ta, 'Answer only the part of the latest question about ' + en + '; do not expand unrelated aspects.');
    });
  }
  if (!initial) return [];
  const match = /^@reading-topic ([a-z]+)$/m.exec(context);
  if (!match || !Object.prototype.hasOwnProperty.call(READING_SECTIONS, match[1])) return [];
  return READING_SECTIONS[match[1] as AiFocus];
}

export function sectionRules(plan: ReadingSection[]): string {
  if (!plan.length) return '';
  return '\nSTRUCTURED READING FORMAT: add the key "details" to the JSON object, an object with exactly these keys in the order listed. Each value is a short, distinct paragraph in the requested language; use null when evidence is insufficient or not applicable. Never force a conclusion. Keep dates only in timing and do not repeat summary, details, positives or cautions.\n' +
    plan.map(s => s.id + ': ' + s.scope).join('\n');
}
