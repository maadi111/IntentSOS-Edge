// Spots calls for help in live speech-recognition text (English, Urdu script, Roman Urdu).
// It scores phrases rather than reacting to single words, so ordinary talk ("fire up the grill",
// "can I help you") does not trigger it. The trained classifier only names the situation.
import { classify, Label } from '../ml/engine';

export type VoiceHit = { id: string; w: number; t: number; at: number; situation?: Label };

type Entry = { id: string; re: RegExp; w: number; situation?: Label };
const E = (id: string, w: number, words: string, situation?: Label): Entry =>
  ({ id, w, situation, re: new RegExp(`(?<=^|\\s)(?:${words})(?=\\s|$)`, 'gu') });

// weight 3 = a clear call for help, 2 = a clear emergency statement, 1 = weak signal on its own
const LEX: Entry[] = [
  E('helpme', 3, 'help me|help me please|please help me|somebody help|someone help|help us|save me|help me help me', 'personal_safety'),
  E('bachao', 3, 'bachao|bacha lo|bachalo|mujhe bachao|koi bachao|bachao mujhe|بچاؤ|بچاو|مجھے بچاؤ|مجھے بچاو|بچا لو', 'personal_safety'),
  E('madadkaro', 3, 'madad karo|meri madad karo|madad kijiye|meri madad kijiye|مدد کرو|میری مدد کرو|مدد کریں|میری مدد کریں|مدد کیجیے', 'personal_safety'),
  E('kohai', 2, 'koi hai|کوئی ہے'),
  E('leaveme', 3, "let me go|leave me alone|don'?t touch me|dont touch me|get off me|stop it please|chhor do mujhe|chor do mujhe|mujhe chhor do|mujhe chor do|چھوڑو مجھے|مجھے چھوڑ دو|ہاتھ مت لگاؤ", 'crime'),
  E('gun', 3, "he has a gun|she has a gun|has a gun|gun shot|gunshot|shots fired|goli chal|goli chali|goli mar|گولی چلی|گولی مار|پستول|bandook|بندوق", 'crime'),
  E('attack', 3, "i am being attacked|i'?m being attacked|mujh par hamla|مجھ پر حملہ|hamla ho gaya|حملہ ہو گیا", 'crime'),
  E('cantbreathe', 3, "i can'?t breathe|i cant breathe|saans nahi aa rahi|saans nahi le pa raha|سانس نہیں آ رہی|سانس نہیں آرہی", 'medical'),
  E('heart', 3, 'heart attack|dil ka daura|دل کا دورہ|chest pain|seene mein dard|سینے میں درد', 'medical'),
  E('notbreathing', 3, "he is not breathing|she is not breathing|not breathing|wo saans nahi le raha|wo saans nahi le rahi|سانس نہیں لے رہا|سانس نہیں لے رہی", 'medical'),
  E('unconscious', 2, 'unconscious|behosh|بے ہوش|بیہوش|passed out|collapsed', 'medical'),
  E('bleeding', 2, 'bleeding|bleeding a lot|khoon beh raha|khoon bah raha|bohat khoon|خون بہہ رہا|بہت خون', 'medical'),
  E('helphelp', 2, 'help help|help help help'),
  E('ambulance', 3, 'call an ambulance|call ambulance|call the ambulance|ambulance bulao|ambulance bulao jaldi|ایمبولینس بلاؤ|ایمبولینس بلاو|ایمبولینس', 'medical'),
  E('police', 2, 'call the police|call police|police bulao|police ko bulao|پولیس کو بلاؤ|پولیس بلاؤ', 'crime'),
  E('1122', 2, 'call 1122|1122 ko call|1122 bulao|ون ون ٹو ٹو', 'medical'),
  E('aag', 2, 'aag lag gayi|aag lag gai|aag lag gaya|aag lag gayee|آگ لگ گئی|آگ لگ گیی|آگ لگی ہے|house is on fire|building is on fire|the house is on fire|fire fire|aag aag|آگ آگ', 'fire'),
  E('accident', 2, 'accident ho gaya|accident ho gya|accident hogaya|ایکسیڈنٹ ہو گیا|حادثہ ہو گیا|hadsa ho gaya|there has been an accident|there was an accident|car crash|گاڑی ٹکرا گئی|gari takra gayi', 'road_accident'),
  E('flood', 2, 'pani bhar gaya|pani barh raha hai|پانی بھر گیا|flood water is rising|earthquake|zalzala|زلزلہ', 'disaster'),
  // weak signals: only count together with something else
  E('help', 1, 'help|helppp|madad|مدد', 'personal_safety'),
  E('emergency', 1, 'emergency|ایمرجنسی', undefined),
  E('khatra', 1, 'khatra|danger|خطرہ'),
  E('fire', 0.5, 'fire|aag|آگ', 'fire'),
  E('accident1', 1, 'accident|ایکسیڈنٹ|hadsa|حادثہ', 'road_accident'),
  E('chor', 1, 'daku|ڈاکو|pakro|پکڑو|pakdo', 'crime'),
];

// ordinary uses that must not count
const BENIGN: RegExp[] = [
  /\b(?:can|could|will|would|may|let me|happy to|glad to|how can i|to|we|i'?ll|ill) help (?:you|him|her|them|us|out|with|me (?:with|to|find|understand|out with|choose|pick|decide|pack|move))\b/g,
  /\bhelp (?:you|with|desk|center|centre|me (?:with|to|find|understand|choose|pick|decide))\b/g,
  /\b(?:need|want|require) help with\b/g,
  /\bhelping\b/g,
  /\bfire (?:up|away|off|the|a|alarm drill|drill|truck|station|department)\b/g,
  /\b(?:you'?re|you are|he'?s|she'?s|they'?re) fired\b/g,
  /\bemergency (?:exit|meeting|room|brake|contact|number|plan|fund|drill|kit)\b/g,
  /\baccident (?:report|insurance|claim|lawyer)\b/g,
];

const NORM = (s: string) => s.toLowerCase()
  .replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[ۀہۃ]/g, 'ہ').replace(/[أإآ]/g, 'ا')
  .replace(/[ً-ٰٟ]/g, '')                 // Arabic diacritics
  .replace(/[^\p{L}\p{N}\s']/gu, ' ').replace(/\s+/g, ' ').trim();

export type VoiceSensitivity = 'low' | 'normal' | 'high';
/** Score the window must reach to raise an alert. */
export const VOICE_THRESHOLD: Record<VoiceSensitivity, number> = { low: 8, normal: 5, high: 3 };

export type VoiceResult = { score: number; hits: VoiceHit[]; situation: Label | null };

export class VoiceDetector {
  private hits: VoiceHit[] = [];
  private prev = '';
  private recent: { t: number; text: string }[] = [];

  constructor(private windowMs = 12000) {}
  reset() { this.hits = []; this.prev = ''; this.recent = []; }

  /** Feed the recognizer's current text (cumulative for the running session). */
  feed(rawText: string, t: number): VoiceResult {
    let text = ` ${NORM(rawText)} `;
    for (const b of BENIGN) text = text.replace(b, ' ');
    text = text.replace(/\s+/g, ' ');
    const trimmed = text.trim();
    // a new session (text no longer extends the last one) means everything in it is new
    const extends_ = this.prev && trimmed.startsWith(this.prev.slice(0, Math.max(5, Math.min(this.prev.length, 12))));
    const tailFrom = extends_ ? Math.max(0, this.prev.length - 14) : 0;
    this.prev = trimmed;
    this.recent.push({ t, text: trimmed });

    const padded = ` ${trimmed} `;
    for (const e of LEX) {
      e.re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = e.re.exec(padded))) {
        const at = m.index;
        const end = at + m[0].length;
        if (end < tailFrom) continue; // old words from earlier in a cumulative transcript
        const dupe = this.hits.find((h) => h.id === e.id && Math.abs(h.at - at) <= 3 && t - h.t < 6000);
        if (dupe) { dupe.t = Math.max(dupe.t, t); dupe.at = at; }
        else this.hits.push({ id: e.id, w: e.w, t, at, situation: e.situation });
      }
    }
    return this.result(t);
  }

  result(t: number): VoiceResult {
    this.hits = this.hits.filter((h) => t - h.t <= this.windowMs);
    this.recent = this.recent.filter((r) => t - r.t <= this.windowMs);
    // an entry counts at most twice, so one long shout cannot run away with the score
    const per = new Map<string, number>();
    let score = 0;
    for (const h of this.hits) {
      const n = (per.get(h.id) ?? 0) + 1; per.set(h.id, n);
      if (n <= 2) score += h.w;
    }
    // situation: the heaviest hit that names one, else the classifier on the recent text
    // 'personal_safety' is the generic one ("help me"), so a more specific hit wins over it
    let situation: Label | null = null, best = 0;
    for (const h of this.hits) if (h.situation && h.situation !== 'personal_safety' && h.w > best) { best = h.w; situation = h.situation; }
    if (!situation && this.hits.some((h) => h.situation === 'personal_safety')) situation = 'personal_safety';
    if (!situation && score > 0) {
      const joined = this.recent.map((r) => r.text).join(' ');
      const p = classify(joined);
      if (!p.empty && p.label !== 'non_emergency' && p.confidence >= 0.5) situation = p.label;
    }
    return { score, hits: [...this.hits], situation };
  }
}
