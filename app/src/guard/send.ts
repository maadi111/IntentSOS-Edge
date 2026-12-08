import * as Location from 'expo-location';
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import type { Contact } from '../storage';
import type { Fix } from './message';

export type SendOutcome = 'sent' | 'composer' | 'nocontacts' | 'failed';

/** A GPS fix without internet. Uses a recent one if a fresh fix is slow, so the alert is never held up. */
export async function getFix(timeoutMs = 8000): Promise<Fix> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      const req = await Location.requestForegroundPermissionsAsync();
      if (req.status !== 'granted') return null;
    }
    const fresh = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), timeoutMs));
    const pos = (await Promise.race([fresh, timeout])) ?? (await Location.getLastKnownPositionAsync().catch(() => null));
    return pos ? { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy } : null;
  } catch { return null; }
}

// Silent SMS only exists on Android, and only through a native module. It is loaded if it is installed
// (see the README); otherwise we fall back to opening the message ready to send.
type DirectSms = { sendDirectSms: (phone: string, text: string) => void };
function directSms(): DirectSms | null {
  if (Platform.OS !== 'android') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const m = require('react-native-direct-sms');
    const mod = (m?.default ?? m) as DirectSms;
    return mod && typeof mod.sendDirectSms === 'function' ? mod : null;
  } catch { return null; }
}
export const canSendSilently = () => directSms() !== null;

export async function sendAlert(contacts: Contact[], full: string, compact: string, autoSend: boolean): Promise<SendOutcome> {
  if (contacts.length === 0) return 'nocontacts';
  const direct = autoSend ? directSms() : null;
  if (direct) {
    try {
      const ok = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.SEND_SMS);
      if (ok === PermissionsAndroid.RESULTS.GRANTED) {
        let sent = 0;
        for (const c of contacts) {
          try { direct.sendDirectSms(c.phone.replace(/[^\d+]/g, ''), compact); sent++; } catch { /* try the next one */ }
        }
        if (sent > 0) return 'sent';
      }
    } catch { /* fall through to the composer */ }
  }
  const to = contacts.map((c) => c.phone.replace(/[^\d+]/g, '')).join(',');
  const sep = Platform.OS === 'ios' ? '&' : '?';
  try { await Linking.openURL(`sms:${to}${sep}body=${encodeURIComponent(full)}`); return 'composer'; } catch { return 'failed'; }
}
