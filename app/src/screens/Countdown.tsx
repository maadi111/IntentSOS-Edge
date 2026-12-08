import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { DEFAULT_EMERGENCY } from '../data/helplines';
import { Alert } from '../guard/guard';
import { buildAlertMessage, buildCompactMessage } from '../guard/message';
import { getFix, sendAlert } from '../guard/send';
import { useLang } from '../i18n';
import { dial } from '../location';
import { Contact, GuardSettings } from '../storage';
import { colors } from '../theme';

type Phase = 'counting' | 'sending' | 'result' | 'cancelled';

/** Full-screen "Are you OK?" countdown. Cancel is the biggest thing on screen. At zero it sends the alert. */
export function Countdown({ alert, contacts, settings, test, onDone, onUnsent }: {
  alert: Alert; contacts: Contact[]; settings: GuardSettings; test: boolean; onDone: (how: 'ok' | 'sent') => void; onUnsent?: () => void;
}) {
  const { t, label } = useLang();
  const [left, setLeft] = useState<number>(settings.countdown);
  const [phase, setPhase] = useState<Phase>('counting');
  const [result, setResult] = useState('');
  const fired = useRef(false);

  // tick + vibrate
  useEffect(() => {
    if (phase !== 'counting') return;
    Vibration.vibrate([0, 500, 500], true);
    const id = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => { clearInterval(id); Vibration.cancel(); };
  }, [phase]);
  useEffect(() => { if (phase === 'counting' && left <= 0) void send(); }, [left, phase]);

  const send = async () => {
    if (fired.current) return; fired.current = true;
    setPhase('sending'); Vibration.cancel();
    if (test) { setResult(t('testNote')); setPhase('result'); return; }
    const fix = await getFix();
    const full = buildAlertMessage({ name: settings.name, reason: alert.reason, situation: alert.situation, fix });
    const compact = buildCompactMessage({ name: settings.name, situation: alert.situation, fix });
    const out = await sendAlert(contacts, full, compact, settings.autoSend);
    if (out !== 'sent') onUnsent?.(); // app may be in the background: make sure the person is told
    setResult(out === 'sent' ? t('alertSent') : out === 'composer' ? t('alertComposer') : out === 'nocontacts' ? t('alertNone') : t('alertFailed'));
    setPhase('result');
  };

  return (
    <View style={styles.root} accessibilityViewIsModal>
      {phase === 'counting' ? (
        <>
          <T size={34} weight="700" color="#fff" style={{ letterSpacing: -0.5 }}>{t('alertTitle')}</T>
          <T size={17} color="#FFE3DF" style={{ marginTop: 10 }}>{test ? t('testNote') : `${t('r_' + alert.reason)}. ${label(alert.situation)}.`}</T>
          <View style={styles.center}>
            <T size={120} weight="700" color="#fff" style={{ letterSpacing: -4 }} accessibilityLiveRegion="polite">{Math.max(0, left)}</T>
            <T size={16} color="#FFE3DF">{t('alertPre')}</T>
          </View>
          <View style={{ gap: 12 }}>
            <Button kind="quiet" title={t('imOk')} onPress={() => { setPhase('cancelled'); onDone('ok'); }} />
            <Button kind="primary" title={t('sendNow')} onPress={() => void send()} />
          </View>
        </>
      ) : phase === 'sending' ? (
        <View style={styles.center}><T size={22} weight="600" color="#fff">{t('sending')}</T></View>
      ) : (
        <>
          <View style={styles.center}>
            <T size={26} weight="700" color="#fff" style={{ textAlign: 'center' }}>{result}</T>
          </View>
          <View style={{ gap: 12 }}>
            <Button kind="primary" title={t('callHelp')} sub={DEFAULT_EMERGENCY} onPress={() => dial(DEFAULT_EMERGENCY)} />
            <Button kind="quiet" title={t('done')} onPress={() => onDone('sent')} />
          </View>
        </>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.red, padding: 24, paddingTop: 56, paddingBottom: 36, zIndex: 50, justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
