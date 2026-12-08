// TypeScript twin of ml/featurize.py. Keep the two in lockstep; app/scripts/parity.ts
// checks them against ml/out/golden.json.
import vocab from '../../assets/model/vocab.json';

const URDU_MAP: Record<string, string> = {
  'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ة': 'ہ', 'ۃ': 'ہ', 'ە': 'ہ', 'ھ': 'ہ', 'ۂ': 'ہ', 'ۓ': 'ے',
};
// Arabic marks/tatweel, zero-width and direction marks (same set as the Python side).
const STRIP = /[ً-ٰٟۖ-ۭـ‌-‏]/g;
const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;

function mapDigit(ch: string): string {
  const c = ch.codePointAt(0)!;
  if (c >= 0x0660 && c <= 0x0669) return String(c - 0x0660);
  if (c >= 0x06f0 && c <= 0x06f9) return String(c - 0x06f0);
  return ch;
}

export function normalize(text: string): string {
  let t = text.normalize('NFKC').toLowerCase().replace(STRIP, '');
  let out = '';
  for (const ch0 of t) {
    const ch = mapDigit(URDU_MAP[ch0] ?? ch0);
    out += LETTER_OR_NUMBER.test(ch) ? ch : ' ';
  }
  return out.split(/\s+/).filter(Boolean).join(' ');
}

export function features(text: string): string[] {
  const n = normalize(text);
  const toks = n ? n.split(' ') : [];
  const feats: string[] = [];
  for (const t of toks) feats.push('w:' + t);
  for (let i = 0; i + 1 < toks.length; i++) feats.push('b:' + toks[i] + ' ' + toks[i + 1]);
  for (const t of toks) {
    const chars = Array.from(' ' + t + ' ');
    for (const k of [2, 3, 4]) {
      for (let i = 0; i + k <= chars.length; i++) feats.push('c:' + chars.slice(i, i + k).join(''));
    }
  }
  return feats;
}

const INDEX = new Map<string, number>();
(vocab.features as string[]).forEach((f, i) => INDEX.set(f, i));
const IDF = vocab.idf as number[];

/** Sparse tf-idf vector (sublinear tf, L2-normalised): feature index -> value. */
export function vectorize(text: string): Map<number, number> {
  const counts = new Map<number, number>();
  for (const f of features(text)) {
    const i = INDEX.get(f);
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  const vec = new Map<number, number>();
  let sq = 0;
  counts.forEach((c, i) => {
    const v = (1 + Math.log(c)) * IDF[i];
    vec.set(i, v);
    sq += v * v;
  });
  const norm = Math.sqrt(sq);
  if (norm > 0) vec.forEach((v, i) => vec.set(i, v / norm));
  return vec;
}
