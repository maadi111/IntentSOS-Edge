// Behaviour tests for the auto-detection logic, using synthetic sensor traces and transcripts.
// Run: npm run guard
import { Guard, Alert } from '../src/guard/guard';
import type { Sensitivity } from '../src/guard/impact';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };

/** deterministic noise */
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const noise = (a: number) => (rnd() - 0.5) * 2 * a;

type Seg = { ms: number; mag: (t: number) => number };
const still = (ms: number, jitter = 0.02): Seg => ({ ms, mag: () => 1 + noise(jitter) });
const walking = (ms: number): Seg => ({ ms, mag: (t) => 1 + 0.5 * Math.sin(t / 110 * Math.PI) + noise(0.1) });
const burst = (ms: number, g: number): Seg => ({ ms, mag: () => g });
const freefall = (ms: number): Seg => ({ ms, mag: () => 0.15 + Math.abs(noise(0.05)) });
const bounce = (): Seg[] => [burst(40, 2.5), still(60, 0.4)];

/** run a trace through a fresh Guard. speeds = [t_ms, m/s] samples. */
function run(segs: Seg[], opt: { sens?: Sensitivity; speeds?: [number, number][]; speech?: [number, string][] } = {}) {
  const alerts: Alert[] = [];
  const g = new Guard((a) => alerts.push(a), opt.sens ?? 'normal');
  const events: { t: number; f: () => void }[] = [];
  let t = 1000;
  for (const s of segs) {
    for (let k = 0; k < s.ms; k += 20, t += 20) { const m = s.mag(k); const tt = t; events.push({ t: tt, f: () => g.feedAccel({ t: tt, x: 0, y: 0, z: m }) }); }
  }
  for (const [st, v] of opt.speeds ?? []) events.push({ t: 1000 + st, f: () => g.feedSpeed(1000 + st, v) });
  for (const [st, txt] of opt.speech ?? []) events.push({ t: 1000 + st, f: () => g.feedSpeech(txt, 1000 + st) });
  events.sort((a, b) => a.t - b.t).forEach((e) => e.f());
  return alerts;
}

// ---- motion ----
check('walking for 30 s: no alert', run([walking(30000)]).length === 0);
check('sitting down hard (2.2 g): no alert', run([still(3000), burst(60, 2.2), still(4000)]).length === 0);
const drop = run([still(2000), freefall(300), burst(30, 9), ...bounce(), still(800), walking(4000)]);
check('phone dropped then picked up within 3 s: no alert', drop.length === 0);
const lie = run([still(2000), freefall(350), burst(30, 6), ...bounce(), still(6000)]);
check('fall then lying still: alert "fall"', lie.length === 1 && lie[0].reason === 'fall' && lie[0].situation === 'medical', JSON.stringify(lie.map((a) => a.reason)));
const hit = run([walking(3000), burst(30, 7), ...bounce(), still(6000)]);
check('hard impact then still: alert "impact"', hit.length === 1 && hit[0].reason === 'impact');
const up = run([freefall(350), burst(30, 6), ...bounce(), still(1500), walking(5000), still(6000)]);
check('fall, then gets up and walks: no alert', up.length === 0);
const crash = run([still(15000), burst(30, 3.4), ...bounce(), walking(500)], { speeds: [[0, 18], [4000, 20], [8000, 20], [12000, 19], [14000, 12], [15500, 0.5]] });
check('sudden stop from 70 km/h with an impact: alert "crash" at once', crash.length === 1 && crash[0].reason === 'crash' && crash[0].situation === 'road_accident', JSON.stringify(crash.map((a) => a.reason)));
const bump = run([still(15000), burst(30, 3.4), ...bounce(), walking(8000)], { speeds: [[0, 18], [10000, 18], [14000, 18], [16000, 17]] });
check('pothole at speed (3.4 g, still driving): no alert', bump.length === 0, JSON.stringify(bump.map((a) => a.reason)));
check('3.4 g while stationary, normal sensitivity: no alert', run([still(2000), burst(30, 3.4), ...bounce(), still(6000)]).length === 0);
check('3.4 g then still, HIGH sensitivity: alert', run([still(2000), burst(30, 3.4), ...bounce(), still(6000)], { sens: 'high' }).length === 1);
check('7 g then still, LOW sensitivity: alert', run([still(2000), burst(30, 7), ...bounce(), still(6000)], { sens: 'low' }).length === 1);
check('5 g then still, LOW sensitivity: no alert', run([still(2000), burst(30, 5), ...bounce(), still(6000)], { sens: 'low' }).length === 0);

// ---- voice ----
const say = (...lines: [number, string][]) => run([still(30000)], { speech: lines });
const one = (txt: string, sens: Sensitivity = 'normal') => run([still(30000)], { sens, speech: [[1000, txt]] });
check('"help me help me": alert', say([1000, 'help me'], [3500, 'help me help me']).length === 1);
check('"bachao bachao": alert, situation personal_safety', (() => { const a = one('bachao bachao'); return a.length === 1 && a[0].situation === 'personal_safety'; })());
check('"aag lag gayi hai bachao": alert as fire', (() => { const a = one('aag lag gayi hai bachao'); return a.length === 1 && a[0].situation === 'fire'; })());
check('Urdu script "بچاؤ بچاؤ": alert', one('بچاؤ بچاؤ').length === 1);
check('"ambulance bulao" twice: alert as medical', (() => { const a = one('ambulance bulao ambulance bulao jaldi'); return a.length === 1 && a[0].situation === 'medical'; })());
check('"he has a gun call the police": alert as crime', (() => { const a = one('he has a gun call the police'); return a.length === 1 && a[0].situation === 'crime'; })());
check('single "help me", normal: no alert (needs more)', one('help me').length === 0);
check('single "help me", HIGH: alert', one('help me', 'high').length === 1);
for (const s of ['can I help you with that', 'how can I help', 'let me help you carry that', 'I need help with my homework', 'fire up the grill', 'you are fired', 'the emergency exit is on the left',
  'what time is it', 'the accident report is ready', 'call me when you get home', 'the movie was great', 'aaj mausam bohat acha hai', 'chai bana do', 'hello how are you', 'help desk is closed'])
  check(`ordinary speech "${s}": no alert`, one(s, 'normal').length === 0);
check('the same ordinary speech on HIGH: still no alert for "can I help you with that"', one('can I help you with that', 'high').length === 0);
check('interim growth ("help" → "help me" → "help me help me") is not double counted', (() => {
  const a = run([still(30000)], { speech: [[1000, 'help'], [1200, 'help me'], [1500, 'help me please']] }); return a.length === 0; })());
check('cumulative iOS-style transcript: old words do not keep the score alive', (() => {
  const t0 = 1000; const a = run([still(40000)], { speech: [[t0, 'bachao'], [t0 + 3000, 'bachao hello how are you'], [t0 + 8000, 'bachao hello how are you doing today'], [t0 + 20000, 'bachao hello how are you doing today everyone']] }); return a.length === 0; })());

// ---- both ----
check('"accident ho gaya" right after a 5 g impact: alert voice_impact', (() => {
  const a = run([still(2000), burst(30, 5), ...bounce(), still(500), walking(9000)], { speech: [[6000, 'accident ho gaya']] });
  return a.length === 1 && a[0].reason === 'voice_impact'; })());
check('after an alert, the same event does not alert again within the snooze', (() => {
  const alerts: Alert[] = []; const g = new Guard((a) => alerts.push(a));
  g.feedSpeech('bachao bachao', 1000); g.feedSpeech('bachao bachao', 5000); g.resolved(6000, 'ok'); g.feedSpeech('bachao bachao', 9000); g.feedSpeech('bachao bachao', 12000);
  return alerts.length === 1; })());
check('after the snooze, it alerts again', (() => {
  const alerts: Alert[] = []; const g = new Guard((a) => alerts.push(a));
  g.feedSpeech('bachao bachao', 1000); g.resolved(2000, 'ok'); g.feedSpeech('bachao bachao', 2000 + 11 * 60_000);
  return alerts.length === 2; })());

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
