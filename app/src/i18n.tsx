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
    tabGuard: 'Protect', guardTitle: 'Protection mode', guardIntro: 'Listens for calls for help and for hard impacts. If it thinks you are in trouble, it counts down and then alerts your trusted contacts with your location. You can cancel any time.',
    guardStart: 'Start protection', guardStop: 'Stop protection', guardOn: 'Protection is on', guardOff: 'Protection is off',
    sensorMotion: 'Crash and fall sensor', sensorVoice: 'Listening for calls for help', sensorPlace: 'Speed from GPS (crash check)',
    stOn: 'On', stOff: 'Off', stNA: 'Not available', stDenied: 'Permission needed', stOnline: 'Needs a setting below',
    sens: 'Sensitivity', low: 'Low', normal: 'Normal', high: 'High', sensNote: 'Higher catches more, and also raises more false alarms. You can always cancel the countdown.',
    yourName: 'Your name in the message', autoSend: 'Send without asking', autoSendNote: 'After the countdown the alert is sent by itself. This only works on Android with the SMS add-on installed. Otherwise the message opens ready for you or someone nearby to send.',
    countdownLen: 'Countdown', onlineSpeech: 'Allow online speech recognition', onlineSpeechNote: 'Only used if the phone has no offline speech model. Audio may then go to the phone’s speech provider. Off by default.',
    voiceToggle: 'Listen for calls for help', testAlert: 'Test the alert (nothing is sent)', needContacts: 'Add at least one trusted contact first.',
    keepOpen: 'Keep the app open with the screen on. Phones pause apps that run in the background, so this version works while the app is in front.',
    alertTitle: 'Are you OK?', alertPre: 'Alerting your contacts in', imOk: "I'm OK, cancel", sendNow: 'Send now', testNote: 'This is a test. Nothing will be sent.',
    sending: 'Sending…', alertSent: 'Alert sent to your contacts.', alertComposer: 'Message ready. Press send.', alertFailed: 'Could not send. Call for help.', alertNone: 'No trusted contacts are saved. Call for help.',
    callHelp: 'Call', done: 'Done', cancelled: 'Cancelled. Stay safe.',
    bgNotifTitle: 'Protection is on', bgNotifText: 'Listening for impacts and calls for help.', bgAlertTitle: 'Are you OK?', bgAlertText: 'Open the app to cancel. Your contacts will be alerted soon.',
    bgSendFailTitle: 'Alert not sent', bgSendFailText: 'Open the app to send the message, or call for help.',
    bgOn: 'Runs in the background with a notification showing. Using the microphone and sensors drains the battery faster.', bgBattery: 'Set battery use to Unrestricted so the phone does not stop it.', bgBatteryBtn: 'Open battery settings',
    r_impact: 'a hard impact, then no movement', r_fall: 'a fall, then no movement', r_crash: 'a sudden stop while travelling', r_voice: 'someone calling for help', r_voice_impact: 'a call for help right after an impact',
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
    tabGuard: 'تحفظ', guardTitle: 'تحفظ موڈ', guardIntro: 'مدد کی پکار اور زور دار جھٹکوں پر کان لگائے رکھتا ہے۔ اگر لگے کہ آپ مشکل میں ہیں تو الٹی گنتی کے بعد آپ کے قابل اعتماد رابطوں کو لوکیشن کے ساتھ اطلاع بھیجتا ہے۔ آپ کسی بھی وقت منسوخ کر سکتے ہیں۔',
    guardStart: 'تحفظ شروع کریں', guardStop: 'تحفظ بند کریں', guardOn: 'تحفظ چل رہا ہے', guardOff: 'تحفظ بند ہے',
    sensorMotion: 'حادثے اور گرنے کا سینسر', sensorVoice: 'مدد کی پکار سن رہا ہے', sensorPlace: 'جی پی ایس سے رفتار (حادثے کی جانچ)',
    stOn: 'چالو', stOff: 'بند', stNA: 'دستیاب نہیں', stDenied: 'اجازت درکار ہے', stOnline: 'نیچے ایک سیٹنگ درکار ہے',
    sens: 'حساسیت', low: 'کم', normal: 'عام', high: 'زیادہ', sensNote: 'زیادہ حساسیت زیادہ واقعات پکڑتی ہے مگر غلط الارم بھی بڑھاتی ہے۔ گنتی آپ ہمیشہ منسوخ کر سکتے ہیں۔',
    yourName: 'پیغام میں آپ کا نام', autoSend: 'پوچھے بغیر بھیجیں', autoSendNote: 'گنتی کے بعد اطلاع خود بخود بھیج دی جاتی ہے۔ یہ صرف اینڈرائیڈ پر اور ایس ایم ایس ایڈ آن کے ساتھ کام کرتا ہے۔ ورنہ پیغام تیار کھل جاتا ہے، آپ یا قریب کوئی شخص بھیج دے۔',
    countdownLen: 'گنتی', onlineSpeech: 'آن لائن آواز کی شناخت کی اجازت', onlineSpeechNote: 'صرف تب جب فون میں آف لائن ماڈل نہ ہو۔ تب آواز فون کے اسپیچ فراہم کنندہ کو جا سکتی ہے۔ بطور ڈیفالٹ بند۔',
    voiceToggle: 'مدد کی پکار سنیں', testAlert: 'الرٹ آزمائیں (کچھ نہیں بھیجا جاتا)', needContacts: 'پہلے کم از کم ایک قابل اعتماد رابطہ شامل کریں۔',
    keepOpen: 'ایپ کھلی رکھیں اور اسکرین آن رکھیں۔ فون پس منظر کی ایپس روک دیتے ہیں، اس لیے یہ ورژن ایپ سامنے ہونے پر کام کرتا ہے۔',
    alertTitle: 'کیا آپ ٹھیک ہیں؟', alertPre: 'آپ کے رابطوں کو اطلاع جانے میں', imOk: 'میں ٹھیک ہوں، منسوخ کریں', sendNow: 'ابھی بھیجیں', testNote: 'یہ آزمائش ہے۔ کچھ نہیں بھیجا جائے گا۔',
    sending: 'بھیج رہا ہے…', alertSent: 'آپ کے رابطوں کو اطلاع بھیج دی گئی۔', alertComposer: 'پیغام تیار ہے۔ بھیج دیں۔', alertFailed: 'بھیج نہیں سکا۔ مدد کے لیے کال کریں۔', alertNone: 'کوئی قابل اعتماد رابطہ محفوظ نہیں۔ مدد کے لیے کال کریں۔',
    callHelp: 'کال', done: 'ٹھیک ہے', cancelled: 'منسوخ۔ محفوظ رہیں۔',
    bgNotifTitle: 'تحفظ چل رہا ہے', bgNotifText: 'جھٹکوں اور مدد کی پکار پر کان لگائے ہوئے ہے۔', bgAlertTitle: 'کیا آپ ٹھیک ہیں؟', bgAlertText: 'منسوخ کرنے کے لیے ایپ کھولیں۔ آپ کے رابطوں کو جلد اطلاع جائے گی۔',
    bgSendFailTitle: 'اطلاع نہیں بھیجی جا سکی', bgSendFailText: 'پیغام بھیجنے کے لیے ایپ کھولیں، یا مدد کے لیے کال کریں۔',
    bgOn: 'پس منظر میں چلتا ہے اور ایک نوٹیفکیشن دکھائی دیتا ہے۔ مائیکروفون اور سینسر بیٹری زیادہ خرچ کرتے ہیں۔', bgBattery: 'بیٹری کا استعمال "بلا پابندی" رکھیں تاکہ فون اسے بند نہ کرے۔', bgBatteryBtn: 'بیٹری سیٹنگز کھولیں',
    r_impact: 'زور دار جھٹکا، پھر کوئی حرکت نہیں', r_fall: 'گرنا، پھر کوئی حرکت نہیں', r_crash: 'سفر کے دوران اچانک رکنا', r_voice: 'کوئی مدد کے لیے پکار رہا ہے', r_voice_impact: 'جھٹکے کے فوراً بعد مدد کی پکار',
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
    tabGuard: 'Tahaffuz', guardTitle: 'Tahaffuz mode', guardIntro: 'Madad ki pukar aur zor daar jhatkon par kaan lagaye rakhta hai. Agar lage ke aap mushkil mein hain to ulti ginti ke baad aap ke bharosay ke rabton ko location ke sath itla bhejta hai. Aap kisi bhi waqt cancel kar sakte hain.',
    guardStart: 'Tahaffuz shuru karein', guardStop: 'Tahaffuz band karein', guardOn: 'Tahaffuz chal raha hai', guardOff: 'Tahaffuz band hai',
    sensorMotion: 'Hadse aur girne ka sensor', sensorVoice: 'Madad ki pukar sun raha hai', sensorPlace: 'GPS se raftaar (hadse ki jaanch)',
    stOn: 'Chalu', stOff: 'Band', stNA: 'Mojood nahi', stDenied: 'Ijazat darkar hai', stOnline: 'Neechay ek setting darkar hai',
    sens: 'Hassasiyat', low: 'Kam', normal: 'Aam', high: 'Ziada', sensNote: 'Ziada hassasiyat ziada waqiyat pakarti hai magar ghalat alarm bhi barhati hai. Ginti aap hamesha cancel kar sakte hain.',
    yourName: 'Message mein aap ka naam', autoSend: 'Poochay baghair bhejein', autoSendNote: 'Ginti ke baad itla khud ba khud bhej di jati hai. Yeh sirf Android par aur SMS add-on ke sath chalta hai. Warna message tayyar khulta hai, aap ya qareeb koi bhej de.',
    countdownLen: 'Ginti', onlineSpeech: 'Online awaz ki shanakht ki ijazat', onlineSpeechNote: 'Sirf tab jab phone mein offline model na ho. Tab awaz phone ke speech provider ko ja sakti hai. Default mein band.',
    voiceToggle: 'Madad ki pukar sunein', testAlert: 'Alert aazmayein (kuch nahi bheja jata)', needContacts: 'Pehle kam az kam ek bharosay ka rabta shamil karein.',
    keepOpen: 'App khuli rakhein aur screen on rakhein. Phone background ki apps rok dete hain, is liye yeh version app samnay hone par kaam karta hai.',
    alertTitle: 'Kya aap theek hain?', alertPre: 'Aap ke rabton ko itla jane mein', imOk: 'Main theek hoon, cancel', sendNow: 'Abhi bhejein', testNote: 'Yeh aazmaish hai. Kuch nahi bheja jayega.',
    sending: 'Bhej raha hai…', alertSent: 'Aap ke rabton ko itla bhej di gayi.', alertComposer: 'Message tayyar hai. Bhej dein.', alertFailed: 'Bhej nahi saka. Madad ke liye call karein.', alertNone: 'Koi bharosay ka rabta mehfooz nahi. Madad ke liye call karein.',
    callHelp: 'Call', done: 'Theek hai', cancelled: 'Cancel. Mehfooz rahein.',
    bgNotifTitle: 'Tahaffuz chal raha hai', bgNotifText: 'Jhatkon aur madad ki pukar par kaan lagaye hue hai.', bgAlertTitle: 'Kya aap theek hain?', bgAlertText: 'Cancel karne ke liye app kholein. Aap ke rabton ko jald itla jayegi.',
    bgSendFailTitle: 'Itla nahi bheji ja saki', bgSendFailText: 'Message bhejne ke liye app kholein, ya madad ke liye call karein.',
    bgOn: 'Background mein chalta hai aur ek notification nazar aati hai. Microphone aur sensor battery ziada kharch karte hain.', bgBattery: 'Battery ka istemal "Unrestricted" rakhein taake phone ise band na kare.', bgBatteryBtn: 'Battery settings kholein',
    r_impact: 'zor daar jhatka, phir koi harkat nahi', r_fall: 'girna, phir koi harkat nahi', r_crash: 'safar ke dauran achanak rukna', r_voice: 'koi madad ke liye pukar raha hai', r_voice_impact: 'jhatke ke foran baad madad ki pukar',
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
