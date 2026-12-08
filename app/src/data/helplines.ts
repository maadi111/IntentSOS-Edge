// Pakistan helpline directory, bundled so it works offline.
// Numbers are the publicly listed national / provincial lines. Always verify locally:
// coverage differs by district and numbers can change.
import type { Label } from '../ml/engine';

export type Helpline = {
  id: string;
  number: string;
  name: { en: string; ur: string; rm: string };
  note?: { en: string; ur: string; rm: string };
};

export const HELPLINES: Helpline[] = [
  { id: 'rescue', number: '1122',
    name: { en: 'Rescue 1122', ur: 'ریسکیو 1122', rm: 'Rescue 1122' },
    note: { en: 'Ambulance, fire, rescue', ur: 'ایمبولینس، آگ، ریسکیو', rm: 'Ambulance, aag, rescue' } },
  { id: 'police', number: '15',
    name: { en: 'Police', ur: 'پولیس', rm: 'Police' },
    note: { en: 'Crime, danger, threats', ur: 'جرم، خطرہ، دھمکی', rm: 'Jurm, khatra, dhamki' } },
  { id: 'fire', number: '16',
    name: { en: 'Fire Brigade', ur: 'فائر بریگیڈ', rm: 'Fire Brigade' },
    note: { en: 'Fires and explosions', ur: 'آگ اور دھماکے', rm: 'Aag aur dhamake' } },
  { id: 'edhi', number: '115',
    name: { en: 'Edhi Ambulance', ur: 'ایدھی ایمبولینس', rm: 'Edhi Ambulance' },
    note: { en: 'Ambulance service', ur: 'ایمبولینس سروس', rm: 'Ambulance service' } },
  { id: 'motorway', number: '130',
    name: { en: 'Motorway Police', ur: 'موٹروے پولیس', rm: 'Motorway Police' },
    note: { en: 'Motorways and highways', ur: 'موٹرویز اور ہائی ویز', rm: 'Motorway aur highway' } },
  { id: 'mohr', number: '1099',
    name: { en: 'Human Rights Helpline (MoHR)', ur: 'ہیومن رائٹس ہیلپ لائن', rm: 'Human Rights Helpline (MoHR)' },
    note: { en: 'Women, children, harassment; 24 hours', ur: 'خواتین، بچے، ہراسانی؛ 24 گھنٹے', rm: 'Khawateen, bachay, harassment; 24 ghante' } },
  { id: 'punjab-women', number: '1043',
    name: { en: "Punjab Women's Helpline", ur: 'پنجاب ویمن ہیلپ لائن', rm: "Punjab Women's Helpline" },
    note: { en: 'Punjab only', ur: 'صرف پنجاب', rm: 'Sirf Punjab' } },
  { id: 'punjab-child', number: '1121',
    name: { en: 'Child Protection Bureau (Punjab)', ur: 'چائلڈ پروٹیکشن بیورو (پنجاب)', rm: 'Child Protection Bureau (Punjab)' },
    note: { en: 'Punjab only', ur: 'صرف پنجاب', rm: 'Sirf Punjab' } },
];

export const DEFAULT_EMERGENCY = '1122';

export const byId = (id: string) => HELPLINES.find((h) => h.id === id)!;

/** Which line to dial first for each class, plus others worth showing. */
export const ACTIONS: Record<Label, { primary: string; also: string[] }> = {
  medical: { primary: 'rescue', also: ['edhi'] },
  fire: { primary: 'fire', also: ['rescue'] },
  crime: { primary: 'police', also: [] },
  road_accident: { primary: 'rescue', also: ['motorway', 'edhi'] },
  disaster: { primary: 'rescue', also: [] },
  personal_safety: { primary: 'police', also: ['mohr', 'punjab-women', 'punjab-child'] },
  non_emergency: { primary: 'rescue', also: [] },
};
