import type { Label } from '../ml/engine';
import type { AlertReason } from './guard';

export const SITUATION_TEXT: Record<Label, string> = {
  medical: 'a medical emergency', fire: 'a fire', crime: 'a threat or violence', road_accident: 'a road accident',
  disaster: 'a disaster', personal_safety: 'they may be in danger', non_emergency: 'a possible emergency',
};
export const REASON_TEXT: Record<AlertReason, string> = {
  impact: 'a hard impact, then no movement',
  fall: 'a fall, then no movement',
  crash: 'a sudden stop while travelling',
  voice: 'someone calling for help',
  voice_impact: 'a call for help right after an impact',
};

export type Fix = { latitude: number; longitude: number; accuracy?: number | null } | null;

/** English first, with a short Roman Urdu line, because the contacts may read either. Kept near one SMS length. */
export function buildAlertMessage(o: { name?: string; reason: AlertReason; situation: Label; fix: Fix; when?: Date; manual?: boolean }): string {
  const who = o.name?.trim() || 'Your contact';
  const t = (o.when ?? new Date()).toTimeString().slice(0, 5);
  const loc = o.fix
    ? `Location: https://maps.google.com/?q=${o.fix.latitude.toFixed(6)},${o.fix.longitude.toFixed(6)}${o.fix.accuracy ? ` (within ${Math.round(o.fix.accuracy)} m)` : ''}`
    : 'Location could not be found.';
  const why = o.manual ? 'They sent this alert themselves.' : `Detected: ${REASON_TEXT[o.reason]}.`;
  return `EMERGENCY from IntentSOS: ${who} may need help (${SITUATION_TEXT[o.situation]}). ${why} ${loc} Time ${t}. Please call them now. ` +
    `${who} ko madad ki zaroorat ho sakti hai, foran rabta karein.`;
}

/** One SMS part (about 150 characters) for silent sending, where a long message could fail. */
export function buildCompactMessage(o: { name?: string; situation: Label; fix: Fix }): string {
  const who = o.name?.trim() || 'Your contact';
  const loc = o.fix ? `https://maps.google.com/?q=${o.fix.latitude.toFixed(5)},${o.fix.longitude.toFixed(5)}` : 'location unknown';
  return `SOS from ${who}: may need help (${SITUATION_TEXT[o.situation]}). ${loc} Call now. Auto alert.`;
}
