// Runs the sensors and the speech recognizer and feeds them to the Guard. Foreground service: the screen is kept on.
import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { Background } from '../../modules/guard-service';
import { Guard, Alert } from './guard';
import type { GuardSettings } from '../storage';

export type VoiceState = 'off' | 'on' | 'unavailable' | 'denied' | 'needs-online';
export type Status = { running: boolean; motion: 'off' | 'on' | 'unavailable'; voice: VoiceState; place: boolean; background?: boolean; note?: string };
export type Texts = { serviceTitle: string; serviceText: string; alertTitle: string; alertText: string };

// The speech module is a native module: it is absent in Expo Go. Load it lazily so the rest still works.
type SR = {
  ExpoSpeechRecognitionModule: {
    start: (o: Record<string, unknown>) => void; stop: () => void; abort: () => void;
    requestPermissionsAsync: () => Promise<{ granted: boolean }>;
    supportsOnDeviceRecognition: () => boolean; isRecognitionAvailable: () => boolean;
    addListener: (e: string, cb: (ev: any) => void) => { remove: () => void };
  };
};
function loadSR(): SR | null {
  try { // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('expo-speech-recognition') as SR; return m?.ExpoSpeechRecognitionModule ? m : null; } catch { return null; }
}

const LANGS = ['en-US', 'ur-PK']; // the recognizer hears one language at a time, so alternate between them

export class GuardService {
  private guard: Guard | null = null;
  private subs: { remove: () => void }[] = [];
  private loc: { remove: () => void } | null = null;
  private active = false;
  private langIdx = 0;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private status: Status = { running: false, motion: 'off', voice: 'off', place: false };

  private texts: Texts | null = null;
  constructor(private onAlertCb: (a: Alert) => void, private onStatus: (s: Status) => void) {}
  private onAlert = (a: Alert) => {
    // App not in front: wake the screen / open the app so the countdown can be seen and cancelled.
    if (this.status.background && AppState.currentState !== 'active' && this.texts) Background.alertNow(this.texts.alertTitle, this.texts.alertText);
    this.onAlertCb(a);
  };
  /** Tell the user something needs them, when the app is not in front (e.g. a message that could not be sent by itself). */
  nudge(title: string, text: string) { if (this.status.background && AppState.currentState !== 'active') Background.alertNow(title, text); }

  private set(p: Partial<Status>) { this.status = { ...this.status, ...p }; this.onStatus(this.status); }
  get current() { return this.status; }
  /** Call after an alert is dismissed or sent. */
  resolved(how: 'ok' | 'sent') { this.guard?.resolved(Date.now(), how); Background.clearAlert(); }
  setSensitivity(s: GuardSettings['sensitivity']) { this.guard?.setSensitivity(s); }

  async start(s: GuardSettings, texts?: Texts) {
    if (this.active) return;
    this.active = true;
    this.texts = texts ?? null;
    this.guard = new Guard(this.onAlert, s.sensitivity);
    this.set({ running: true });
    await this.startBackground(s);

    // motion
    try {
      if (await Accelerometer.isAvailableAsync()) {
        Accelerometer.setUpdateInterval(20);
        this.subs.push(Accelerometer.addListener(({ x, y, z }) => this.guard?.feedAccel({ t: Date.now(), x, y, z })));
        this.set({ motion: 'on' });
      } else this.set({ motion: 'unavailable' });
    } catch { this.set({ motion: 'unavailable' }); }

    // speed, so a sudden stop from vehicle speed can be recognised (best effort)
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status === 'granted') {
        this.loc = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 2000, distanceInterval: 0 },
          (l) => this.guard?.feedSpeed(l.timestamp || Date.now(), l.coords.speed ?? 0));
        this.set({ place: true });
      }
    } catch { /* optional */ }

    if (s.voice) await this.startVoice(s);
  }

  /**
   * Android: a foreground service keeps the process alive with the screen off. It has to be started while the app is
   * in front, and Android 14 checks that the microphone / location permissions are already granted, so ask first.
   * Anywhere else (or without the native module) fall back to keeping the screen on.
   */
  private async startBackground(s: GuardSettings) {
    let ok = false;
    if (Background.available && this.texts) {
      try {
        if (Platform.OS === 'android' && Number(Platform.Version) >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS' as never);
        await Location.requestForegroundPermissionsAsync();
        if (s.voice) await loadSR()?.ExpoSpeechRecognitionModule.requestPermissionsAsync();
        ok = Background.start(this.texts.serviceTitle, this.texts.serviceText);
      } catch { ok = false; }
    }
    if (ok) this.set({ background: true });
    else { this.set({ background: false }); activateKeepAwakeAsync('intentsos-guard').catch(() => {}); }
  }

  private async startVoice(s: GuardSettings) {
    const sr = loadSR();
    if (!sr) { this.set({ voice: 'unavailable', note: 'Voice listening needs a development build (it does not run in Expo Go).' }); return; }
    const M = sr.ExpoSpeechRecognitionModule;
    try {
      if (!M.isRecognitionAvailable()) { this.set({ voice: 'unavailable' }); return; }
      const onDevice = M.supportsOnDeviceRecognition();
      if (!onDevice && !s.onlineSpeech) { this.set({ voice: 'needs-online', note: 'No offline speech model on this phone. Allow online recognition, or install one in the phone settings.' }); return; }
      const perm = await M.requestPermissionsAsync();
      if (!perm.granted) { this.set({ voice: 'denied' }); return; }
      this.subs.push(M.addListener('result', (e) => {
        const text: string | undefined = e?.results?.[0]?.transcript;
        if (text) this.guard?.feedSpeech(text, Date.now());
      }));
      this.subs.push(M.addListener('end', () => this.scheduleRestart(s, onDevice, 250)));
      this.subs.push(M.addListener('error', () => this.scheduleRestart(s, onDevice, 1500)));
      this.set({ voice: 'on', note: undefined });
      this.listen(s, onDevice);
    } catch { this.set({ voice: 'unavailable' }); }
  }

  private listen(s: GuardSettings, onDevice: boolean) {
    const sr = loadSR(); if (!sr || !this.active) return;
    try {
      sr.ExpoSpeechRecognitionModule.start({
        lang: LANGS[this.langIdx % LANGS.length], interimResults: true, continuous: true,
        requiresOnDeviceRecognition: onDevice, addsPunctuation: false,
      });
    } catch { this.scheduleRestart(s, onDevice, 2000); }
  }
  private scheduleRestart(s: GuardSettings, onDevice: boolean, ms: number) {
    if (!this.active || this.restartTimer) return;
    this.langIdx++;
    this.restartTimer = setTimeout(() => { this.restartTimer = null; this.listen(s, onDevice); }, ms);
  }

  stop() {
    this.active = false;
    if (this.restartTimer) { clearTimeout(this.restartTimer); this.restartTimer = null; }
    this.subs.forEach((x) => x.remove()); this.subs = [];
    this.loc?.remove(); this.loc = null;
    try { loadSR()?.ExpoSpeechRecognitionModule.abort(); } catch { /* not running */ }
    deactivateKeepAwake('intentsos-guard');
    Background.stop();
    this.guard = null;
    this.set({ running: false, motion: 'off', voice: 'off', place: false, background: false, note: undefined });
  }
}
