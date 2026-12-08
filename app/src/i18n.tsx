import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Label } from './ml/engine';

export type Lang = 'en' | 'ur' | 'rm';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ur', label: 'اردو' },
  { id: 'rm', label: 'Roman Urdu' },
];

type Dict = Record<string, string>;
const S: Record<Lang, Dict> = {
  en: {
    appName: 'IntentSOS', offline: 'Works offline', call: 'Call', tabHome: 'Home', tabLines: 'Helplines', tabPeople: 'Contacts', tabSettings: 'Settings',
    prompt: "What's happening?", placeholder: 'Describe it in a few words…', check: 'Check', hint: 'Runs on your phone. Nothing is sent anywhere.',
    back: 'Back', strong: 'Strong match', likely: 'Likely match', callNow: 'Call', shareLoc: 'Share my location', sharing: 'Getting location…',
    other: 'Other possibilities', notRight: 'Not right? Choose yourself', pickType: 'What is it closest to?',
    unsureTitle: "I'm not sure", unsureBody: "If it's urgent, don't wait. Call now.", callAnyway: 'Call anyway',
    notEmergencyTitle: "Doesn't sound like an emergency", notEmergencyBody: 'If you are in danger or unsure, you can still call.',
    locSmsBody: 'I need help. My location:', locDenied: 'Location permission was denied. You can still share by text.', locFail: "Couldn't get a location fix. Try outside or near a window.",
    helplines: 'Helplines', helplinesNote: 'Tap a line to call. Numbers are bundled in the app. Please verify locally.',
    contacts: 'Trusted contacts', contactsNote: 'Up to 5 people. "Share my location" opens a text message to them. You send it.', name: 'Name', phone: 'Phone number', add: 'Add', remove: 'Remove', noContacts: 'No contacts yet.',
    settings: 'Settings', language: 'Language', about: 'About',
    aboutBody: 'IntentSOS reads your words on this phone and suggests which service to call. It is a small prototype model trained on a hand-written dataset, so it can be wrong. When in doubt, call.',
    shareSent: 'Message opened. Send it when ready.',
    medical: 'Medical emergency', fire: 'Fire', crime: 'Crime or violence', road_accident: 'Road accident', disaster: 'Disaster', personal_safety: 'Personal safety', non_emergency: 'Not an emergency',
    c1: 'Chest pain, hard to breathe', c2: 'Fire in the house', c3: 'Someone is following me', c4: 'Car crash on the road', c5: 'Flood water is rising',
  },
  ur: {
    appName: 'IntentSOS', offline: 'بغیر انٹرنیٹ چلتا ہے', call: 'کال', tabHome: 'ہوم', tabLines: 'ہیلپ لائنز', tabPeople: 'رابطے', tabSettings: 'سیٹنگز',
    prompt: 'کیا ہو رہا ہے؟', placeholder: 'چند الفاظ میں بتائیں…', check: 'جانچیں', hint: 'آپ کے فون پر چلتا ہے۔ کچھ بھی کہیں نہیں بھیجا جاتا۔',
    back: 'واپس', strong: 'مضبوط مطابقت', likely: 'ممکنہ مطابقت', callNow: 'کال کریں', shareLoc: 'میری لوکیشن بھیجیں', sharing: 'لوکیشن حاصل ہو رہی ہے…',
    other: 'دوسرے امکانات', notRight: 'غلط ہے؟ خود چنیں', pickType: 'یہ سب سے زیادہ کس سے ملتا ہے؟',
    unsureTitle: 'مجھے یقین نہیں', unsureBody: 'اگر معاملہ سنگین ہے تو انتظار نہ کریں۔ ابھی کال کریں۔', callAnyway: 'پھر بھی کال کریں',
    notEmergencyTitle: 'یہ ایمرجنسی نہیں لگتی', notEmergencyBody: 'اگر آپ خطرے میں ہیں یا یقین نہیں تو پھر بھی کال کر سکتے ہیں۔',
    locSmsBody: 'مجھے مدد چاہیے۔ میری لوکیشن:', locDenied: 'لوکیشن کی اجازت نہیں ملی۔ آپ پھر بھی ٹیکسٹ کر سکتے ہیں۔', locFail: 'لوکیشن نہیں مل سکی۔ کھلی جگہ یا کھڑکی کے پاس کوشش کریں۔',
    helplines: 'ہیلپ لائنز', helplinesNote: 'کال کے لیے لائن پر ٹیپ کریں۔ نمبر ایپ میں موجود ہیں۔ براہ کرم مقامی طور پر تصدیق کریں۔',
    contacts: 'قابل اعتماد رابطے', contactsNote: 'زیادہ سے زیادہ 5 افراد۔ "میری لوکیشن بھیجیں" انہیں ٹیکسٹ میسج کھولتا ہے۔ بھیجنا آپ کو ہے۔', name: 'نام', phone: 'فون نمبر', add: 'شامل کریں', remove: 'ہٹائیں', noContacts: 'ابھی کوئی رابطہ نہیں۔',
    settings: 'سیٹنگز', language: 'زبان', about: 'تعارف',
    aboutBody: 'IntentSOS آپ کے الفاظ فون پر ہی پڑھ کر بتاتا ہے کہ کس سروس کو کال کریں۔ یہ ہاتھ سے لکھے گئے چھوٹے ڈیٹا سیٹ پر بنا ایک ابتدائی ماڈل ہے، اس لیے غلط ہو سکتا ہے۔ شک ہو تو کال کریں۔',
    shareSent: 'میسج کھل گیا ہے۔ تیار ہوں تو بھیج دیں۔',
    medical: 'طبی ایمرجنسی', fire: 'آگ', crime: 'جرم یا تشدد', road_accident: 'سڑک کا حادثہ', disaster: 'قدرتی آفت', personal_safety: 'ذاتی تحفظ', non_emergency: 'ایمرجنسی نہیں',
    c1: 'سینے میں درد، سانس لینا مشکل', c2: 'گھر میں آگ لگ گئی', c3: 'کوئی میرا پیچھا کر رہا ہے', c4: 'سڑک پر گاڑی کا حادثہ', c5: 'سیلاب کا پانی بڑھ رہا ہے',
  },
  rm: {
    appName: 'IntentSOS', offline: 'Bagair internet chalta hai', call: 'Call', tabHome: 'Home', tabLines: 'Helplines', tabPeople: 'Rabte', tabSettings: 'Settings',
    prompt: 'Kya ho raha hai?', placeholder: 'Chand lafzon mein batayein…', check: 'Check karein', hint: 'Aap ke phone par chalta hai. Kuch bhi kahin nahi bheja jata.',
    back: 'Wapas', strong: 'Mazboot mutabiqat', likely: 'Mumkin mutabiqat', callNow: 'Call karein', shareLoc: 'Meri location bhejein', sharing: 'Location mil rahi hai…',
    other: 'Doosre imkanat', notRight: 'Ghalat hai? Khud chunein', pickType: 'Yeh sab se ziada kis se milta hai?',
    unsureTitle: 'Mujhe yaqeen nahi', unsureBody: 'Agar mamla seriously hai to intezar na karein. Abhi call karein.', callAnyway: 'Phir bhi call karein',
    notEmergencyTitle: 'Yeh emergency nahi lagti', notEmergencyBody: 'Agar aap khatre mein hain ya yaqeen nahi to phir bhi call kar sakte hain.',
    locSmsBody: 'Mujhe madad chahiye. Meri location:', locDenied: 'Location ki ijazat nahi mili. Aap phir bhi text kar sakte hain.', locFail: 'Location nahi mil saki. Khuli jagah ya khirki ke paas koshish karein.',
    helplines: 'Helplines', helplinesNote: 'Call ke liye line par tap karein. Numbers app mein mojood hain. Meharbani karke local tor par tasdeeq karein.',
    contacts: 'Bharosay ke rabte', contactsNote: 'Ziada se ziada 5 log. "Meri location bhejein" unhein text message kholta hai. Bhejna aap ko hai.', name: 'Naam', phone: 'Phone number', add: 'Shamil karein', remove: 'Hatayein', noContacts: 'Abhi koi rabta nahi.',
    settings: 'Settings', language: 'Zaban', about: 'Taaruf',
    aboutBody: 'IntentSOS aap ke alfaz phone par hi parh kar batata hai ke kis service ko call karein. Yeh haath se likhay chhotay dataset par bana ibtidai model hai, is liye ghalat ho sakta hai. Shak ho to call karein.',
    shareSent: 'Message khul gaya hai. Tayyar hon to bhej dein.',
    medical: 'Medical emergency', fire: 'Aag', crime: 'Jurm ya tashaddud', road_accident: 'Sarak ka hadsa', disaster: 'Qudrati aafat', personal_safety: 'Zaati tahaffuz', non_emergency: 'Emergency nahi',
    c1: 'Seenay mein dard, saans mushkil', c2: 'Ghar mein aag lag gayi', c3: 'Koi mera peecha kar raha hai', c4: 'Sarak par gari ka hadsa', c5: 'Sailab ka pani barh raha hai',
  },
};

export const CHIP_KEYS = ['c1', 'c2', 'c3', 'c4', 'c5'] as const;

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string; label: (l: Label) => string; rtl: boolean };
const LangCtx = createContext<Ctx>(null as unknown as Ctx);
const KEY = 'intentsos.lang';

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'en' || v === 'ur' || v === 'rm') setLangState(v); }).catch(() => {});
  }, []);
  const setLang = (l: Lang) => { setLangState(l); AsyncStorage.setItem(KEY, l).catch(() => {}); };
  const t = (k: string) => S[lang][k] ?? S.en[k] ?? k;
  return <LangCtx.Provider value={{ lang, setLang, t, label: (l) => t(l), rtl: lang === 'ur' }}>{children}</LangCtx.Provider>;
}
export const useLang = () => useContext(LangCtx);
