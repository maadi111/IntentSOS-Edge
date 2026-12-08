// Combines the motion detector and the voice detector into one decision: "should we start the countdown?"
// The countdown itself (and the chance to cancel) lives in the UI; this module only decides.
import type { Label } from '../ml/engine';
import { AccelSample, ImpactDetector, Sensitivity } from './impact';
import { VOICE_THRESHOLD, VoiceDetector } from './voice';

export type AlertReason = 'impact' | 'fall' | 'crash' | 'voice' | 'voice_impact';
export type Alert = {
  reason: AlertReason;
  situation: Label;
  /** short human-readable facts that led to the alert, for the log */
  evidence: string[];
  t: number;
};

const VEHICLE_MPS = 8;         // about 29 km/h: above this we assume the phone is in a vehicle
const STOPPED_MPS = 3;
const SPEED_WINDOW_MS = 10000;
const CRASH_WAIT_MS = 6000;
const VOICE_AFTER_IMPACT_MS = 20000;
const VOICE_LOW_SCORE = 2;     // a call for help right after an impact needs much less
const SNOOZE_MS = { ok: 10 * 60_000, sent: 5 * 60_000 };

export class Guard {
  private motion: ImpactDetector;
  private voice = new VoiceDetector();
  private speeds: { t: number; v: number }[] = [];
  private lastImpact: { t: number; peak: number; fall: boolean; vehicle: boolean } | null = null;
  private quietUntil = 0;
  private pendingCrash: { t: number; peak: number } | null = null;
  private sensitivity: Sensitivity;

  constructor(private onAlert: (a: Alert) => void, sensitivity: Sensitivity = 'normal') {
    this.sensitivity = sensitivity;
    this.motion = new ImpactDetector(sensitivity);
  }

  setSensitivity(s: Sensitivity) { this.sensitivity = s; this.motion.setSensitivity(s); }

  /** The user dismissed an alert ("I'm OK") or it was sent: stay quiet for a while. */
  resolved(t: number, how: 'ok' | 'sent') { this.quietUntil = t + SNOOZE_MS[how]; this.lastImpact = null; this.pendingCrash = null; this.voice.reset(); }

  feedSpeed(t: number, mps: number) {
    this.speeds.push({ t, v: Math.max(0, mps) });
    this.speeds = this.speeds.filter((s) => t - s.t <= SPEED_WINDOW_MS);
    // GPS speed lags the impact by a second or two: an impact in a moving vehicle followed by a stop is a crash
    if (this.pendingCrash) {
      if (t - this.pendingCrash.t > CRASH_WAIT_MS) this.pendingCrash = null;
      else if (mps <= STOPPED_MPS) {
        const c = this.pendingCrash; this.pendingCrash = null;
        this.fire('crash', 'road_accident', [`impact ${c.peak.toFixed(1)} g`, 'stopped suddenly from vehicle speed'], t);
      }
    }
  }
  private inVehicle(t: number) { return this.speeds.some((s) => t - s.t <= SPEED_WINDOW_MS && s.v >= VEHICLE_MPS); }
  private nowSpeed() { return this.speeds.length ? this.speeds[this.speeds.length - 1].v : 0; }

  feedAccel(s: AccelSample) {
    const vehicle = this.inVehicle(s.t);
    const ev = this.motion.feed(s, vehicle);
    if (!ev) return;
    if (ev.kind === 'impact') {
      this.lastImpact = { t: ev.t, peak: ev.peak, fall: ev.fall, vehicle };
      // sudden stop from vehicle speed + impact: do not wait for stillness (occupants may move)
      if (vehicle) {
        if (this.nowSpeed() <= STOPPED_MPS) this.fire('crash', 'road_accident', [`impact ${ev.peak.toFixed(1)} g`, 'sudden stop from vehicle speed'], ev.t);
        else this.pendingCrash = { t: ev.t, peak: ev.peak };
      }
      return;
    }
    // impact followed by stillness
    const reason: AlertReason = this.lastImpact?.vehicle ? 'crash' : ev.fall ? 'fall' : 'impact';
    const situation: Label = reason === 'crash' ? 'road_accident' : 'medical';
    this.fire(reason, situation, [`${ev.fall ? 'fall' : 'impact'} ${ev.peak.toFixed(1)} g`, 'no movement afterwards'], ev.t);
  }

  /** text = the recognizer's current text for the running session */
  feedSpeech(text: string, t: number) {
    const r = this.voice.feed(text, t);
    const after = this.lastImpact && t - this.lastImpact.t <= VOICE_AFTER_IMPACT_MS;
    const need = after ? VOICE_LOW_SCORE : VOICE_THRESHOLD[this.sensitivity];
    if (r.score < need) return;
    const ids = [...new Set(r.hits.map((h) => h.id))];
    this.fire(after ? 'voice_impact' : 'voice', r.situation ?? (after ? 'medical' : 'personal_safety'),
      [`heard a call for help (${ids.join(', ')})`, ...(after ? ['right after an impact'] : [])], t);
  }

  private fire(reason: AlertReason, situation: Label, evidence: string[], t: number) {
    if (t < this.quietUntil) return;
    this.quietUntil = t + 60_000;              // the UI takes over; resolved() sets the real snooze
    this.voice.reset();
    this.onAlert({ reason, situation, evidence, t });
  }
}
