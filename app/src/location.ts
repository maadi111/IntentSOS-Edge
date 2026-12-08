import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import type { Contact } from './storage';

export type ShareResult = 'opened' | 'denied' | 'nofix' | 'unsupported';

/** Gets a GPS fix (works without internet) and opens the SMS composer pre-filled for the contacts. */
export async function shareLocation(contacts: Contact[], intro: string): Promise<ShareResult> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') return 'denied';
  let pos = null as Location.LocationObject | null;
  try {
    pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch {
    pos = await Location.getLastKnownPositionAsync().catch(() => null);
  }
  if (!pos) return 'nofix';
  const { latitude, longitude } = pos.coords;
  const body = `${intro} https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  const to = contacts.map((c) => c.phone.replace(/[^\d+]/g, '')).join(',');
  const sep = Platform.OS === 'ios' ? '&' : '?';
  try {
    await Linking.openURL(`sms:${to}${sep}body=${encodeURIComponent(body)}`);
    return 'opened';
  } catch { return 'unsupported'; }
}

export const dial = (n: string) => Linking.openURL(`tel:${n}`).catch(() => {});
