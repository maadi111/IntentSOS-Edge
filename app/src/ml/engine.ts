// Pure-TypeScript inference: softmax(W x + b) over the sparse tf-idf vector.
// Runs identically in Expo Go, on device builds and on web; no native module required.
import { vectorize } from './featurize';
import { LABELS, N_CLASSES, N_FEATURES, WEIGHTS_B64 } from './weights';

export type Label = (typeof LABELS)[number];
export type Prediction = {
  label: Label;
  confidence: number;
  ranked: { label: Label; p: number }[];
  /** true when the text shares no vocabulary with the model (e.g. empty or unknown script) */
  empty: boolean;
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeB64(s: string): Uint8Array {
  const lookup = new Uint8Array(128);
  for (let i = 0; i < B64.length; i++) lookup[B64.charCodeAt(i)] = i;
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((s.length / 4) * 3 - pad);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const n = (lookup[s.charCodeAt(i)] << 18) | (lookup[s.charCodeAt(i + 1)] << 12) |
      (lookup[s.charCodeAt(i + 2)] << 6) | lookup[s.charCodeAt(i + 3)];
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

let W: Float32Array | null = null; // [N_CLASSES][N_FEATURES] row-major, then N_CLASSES intercepts

function weights(): Float32Array {
  if (!W) {
    const bytes = decodeB64(WEIGHTS_B64);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const arr = new Float32Array(bytes.byteLength / 4);
    for (let i = 0; i < arr.length; i++) arr[i] = dv.getFloat32(i * 4, true);
    W = arr;
  }
  return W;
}

export function probabilities(text: string): { probs: number[]; empty: boolean } {
  const w = weights();
  const x = vectorize(text);
  const z = new Array<number>(N_CLASSES);
  for (let c = 0; c < N_CLASSES; c++) {
    let s = w[N_CLASSES * N_FEATURES + c];
    const base = c * N_FEATURES;
    x.forEach((v, i) => { s += w[base + i] * v; });
    z[c] = s;
  }
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  return { probs: e.map((v) => v / sum), empty: x.size === 0 };
}

export function classify(text: string): Prediction {
  const { probs, empty } = probabilities(text);
  const ranked = LABELS.map((label, i) => ({ label, p: probs[i] })).sort((a, b) => b.p - a.p);
  return { label: ranked[0].label, confidence: ranked[0].p, ranked, empty };
}
