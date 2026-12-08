// Golden-file parity: TS featurizer + engine must reproduce the Python side.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vectorize } from '../src/ml/featurize';
import { probabilities } from '../src/ml/engine';

const g = JSON.parse(readFileSync(join(__dirname, '../../ml/out/golden.json'), 'utf8'));
let maxVec = 0, maxProb = 0, bad = 0;
for (const c of g.cases) {
  const v = vectorize(c.text);
  const want: Record<string, number> = c.vec;
  const keys = new Set([...Object.keys(want), ...[...v.keys()].map(String)]);
  let d = 0;
  keys.forEach((k) => { d = Math.max(d, Math.abs((v.get(Number(k)) ?? 0) - (want[k] ?? 0))); });
  const { probs } = probabilities(c.text);
  let dp = 0;
  probs.forEach((p, i) => { dp = Math.max(dp, Math.abs(p - c.probs[i])); });
  maxVec = Math.max(maxVec, d); maxProb = Math.max(maxProb, dp);
  if (d > 1e-6 || dp > 1e-5) { bad++; console.log('MISMATCH', JSON.stringify(c.text), d, dp); }
}
console.log(`cases=${g.cases.length} max|vec diff|=${maxVec.toExponential(2)} max|prob diff|=${maxProb.toExponential(2)} mismatches=${bad}`);
process.exit(bad ? 1 : 0);
