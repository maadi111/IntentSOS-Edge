// Crash / fall detection from accelerometer samples (in g). Pure TypeScript, no native dependency.
//
// What it looks for, in order:
//   1. optional free fall (total acceleration near 0 g for a moment)
//   2. a hard impact (total acceleration above a threshold)
//   3. the phone then lying still for a few seconds (nobody picked it up, nobody moved)
// An impact on its own is not enough: dropping a phone, bumping a table or sitting down hard all spike.
// If the phone starts moving like a person walking again, the candidate is cancelled.

export type Sensitivity = 'low' | 'normal' | 'high';
export type AccelSample = { t: number; x: number; y: number; z: number };
export type ImpactEvent =
  | { kind: 'impact'; t: number; peak: number; fall: boolean }
  | { kind: 'still'; t: number; impactAt: number; peak: number; fall: boolean };

/** Peak total acceleration (g) that counts as a hard impact. */
export const IMPACT_G: Record<Sensitivity, number> = { low: 6, normal: 4.5, high: 3.2 };

const FREEFALL_G = 0.4;
const FREEFALL_MS = 120;
const FALL_LINK_MS = 800;       // free fall must end this close to the impact to count as a fall
const REFRACTORY_MS = 1500;
const SETTLE_MS = 1000;         // ignore the bounce right after the impact
const STILL_G = 0.15;           // |mag - 1 g| below this = lying still
const STILL_MS = 3000;
const WALK_G = 0.25;            // |mag - 1 g| above this for WALK_MS = the person is up and moving
const WALK_MS = 1500;
const GIVE_UP_MS = 15000;

export class ImpactDetector {
  private ffStart: number | null = null;
  private ffEnd = -1e9;
  private cand: { t: number; peak: number; fall: boolean } | null = null;
  private ema = 0;
  private lastT = 0;
  private stillSince: number | null = null;
  private walkSince: number | null = null;
  private lastImpactT = -1e9;

  constructor(private sensitivity: Sensitivity = 'normal') {}
  setSensitivity(s: Sensitivity) { this.sensitivity = s; }

  /** vehicle=true (recent GPS speed) lowers the impact threshold, because crashes in a car are cushioned. */
  feed(s: AccelSample, vehicle = false): ImpactEvent | null {
    const mag = Math.hypot(s.x, s.y, s.z);
    const dt = this.lastT ? Math.max(1, s.t - this.lastT) : 20;
    this.lastT = s.t;
    const a = 1 - Math.exp(-dt / 400);
    this.ema += a * (Math.abs(mag - 1) - this.ema);

    // free fall
    if (mag < FREEFALL_G) {
      if (this.ffStart === null) this.ffStart = s.t;
    } else if (this.ffStart !== null) {
      if (s.t - this.ffStart >= FREEFALL_MS) this.ffEnd = s.t;
      this.ffStart = null;
    }

    const thr = IMPACT_G[this.sensitivity] * (vehicle ? 0.7 : 1);
    if (mag >= thr && s.t - this.lastImpactT > REFRACTORY_MS) {
      this.lastImpactT = s.t;
      this.cand = { t: s.t, peak: mag, fall: s.t - this.ffEnd <= FALL_LINK_MS };
      this.stillSince = null; this.walkSince = null;
      return { kind: 'impact', t: s.t, peak: mag, fall: this.cand.fall };
    }
    if (!this.cand) return null;
    if (mag > this.cand.peak && s.t - this.cand.t < 400) this.cand.peak = mag;

    const since = s.t - this.cand.t;
    if (since < SETTLE_MS) return null;
    if (since > GIVE_UP_MS) { this.cand = null; return null; }

    if (this.ema > WALK_G) {
      this.walkSince ??= s.t;
      if (s.t - this.walkSince >= WALK_MS) { this.cand = null; return null; }
    } else this.walkSince = null;

    if (this.ema < STILL_G) {
      this.stillSince ??= s.t;
      if (s.t - this.stillSince >= STILL_MS) {
        const c = this.cand; this.cand = null;
        return { kind: 'still', t: s.t, impactAt: c.t, peak: c.peak, fall: c.fall };
      }
    } else this.stillSince = null;
    return null;
  }
}
