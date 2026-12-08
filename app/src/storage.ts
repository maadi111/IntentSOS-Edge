import AsyncStorage from '@react-native-async-storage/async-storage';

export type Contact = { id: string; name: string; phone: string };
const KEY = 'intentsos.contacts';

export async function loadContacts(): Promise<Contact[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Contact[]) : [];
  } catch { return []; }
}
export async function saveContacts(c: Contact[]) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(c)); } catch { /* storage unavailable */ }
}

export type GuardSettings = {
  name: string;
  sensitivity: 'low' | 'normal' | 'high';
  /** true: send after the countdown without a tap (Android with a direct-SMS module). false: open the message ready to send. */
  autoSend: boolean;
  countdown: 10 | 15 | 30;
  /** listen for calls for help */
  voice: boolean;
  /** allow speech recognition that may send audio to the phone's speech provider when no on-device model exists */
  onlineSpeech: boolean;
};
export const DEFAULT_GUARD: GuardSettings = { name: '', sensitivity: 'normal', autoSend: true, countdown: 15, voice: true, onlineSpeech: false };
const GKEY = 'intentsos.guard';
export async function loadGuard(): Promise<GuardSettings> {
  try { const raw = await AsyncStorage.getItem(GKEY); return raw ? { ...DEFAULT_GUARD, ...JSON.parse(raw) } : DEFAULT_GUARD; } catch { return DEFAULT_GUARD; }
}
export async function saveGuard(g: GuardSettings) { try { await AsyncStorage.setItem(GKEY, JSON.stringify(g)); } catch { /* storage unavailable */ } }
