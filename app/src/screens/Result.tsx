import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { ACTIONS, byId, DEFAULT_EMERGENCY } from '../data/helplines';
import { useLang } from '../i18n';
import { classify, Label } from '../ml/engine';
import { dial, shareLocation } from '../location';
import { Contact } from '../storage';
import { colors, radius } from '../theme';

const PICKABLE: Label[] = ['medical', 'fire', 'crime', 'road_accident', 'disaster', 'personal_safety'];
const SURE = 0.55;

export function Result({ text, contacts, onBack }: { text: string; contacts: Contact[]; onBack: () => void }) {
  const { t, label, lang } = useLang();
  const pred = useMemo(() => classify(text), [text]);
  const [manual, setManual] = useState<Label | null>(null);
  const [picking, setPicking] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const lowConfidence = !manual && (pred.empty || pred.confidence < SURE);
  const notEmergency = !manual && !lowConfidence && pred.label === 'non_emergency';
  const shown: Label = manual ?? pred.label;
  const alternatives = manual || lowConfidence ? [] : pred.ranked.slice(1, 3).filter((r) => r.p >= 0.1);
  const act = ACTIONS[shown];
  const primary = byId(act.primary);
  const callNumber = lowConfidence || notEmergency ? DEFAULT_EMERGENCY : primary.number;
  const emergencyShown = !lowConfidence && !notEmergency;

  const share = async () => {
    setBusy(true); setStatus(t('sharing'));
    const intro = `${t('locSmsBody')}`;
    const r = await shareLocation(contacts, intro);
    setBusy(false);
    setStatus(r === 'opened' ? t('shareSent') : r === 'denied' ? t('locDenied') : t('locFail'));
  };

  const title = lowConfidence ? t('unsureTitle') : notEmergency ? t('notEmergencyTitle') : label(shown);
  const body = lowConfidence ? t('unsureBody') : notEmergency ? t('notEmergencyBody') : '';

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
        <T size={17} color={colors.sub}>‹ {t('back')}</T>
      </Pressable>

      <T size={32} weight="700" style={{ letterSpacing: -0.4, marginTop: 8 }}>{title}</T>
      {body ? <T size={17} color={colors.sub} style={{ marginTop: 8 }}>{body}</T> : null}

      {emergencyShown && !manual ? (
        <T size={14} color={colors.sub} style={{ marginTop: 10 }}>{pred.confidence >= 0.85 ? t('strong') : t('likely')}</T>
      ) : null}

      <View style={{ marginTop: 26, gap: 12 }}>
        <Button
          kind="danger"
          title={lowConfidence || notEmergency ? t('callAnyway') : t('callNow')}
          sub={`${callNumber}`}
          onPress={() => dial(callNumber)}
        />
        {emergencyShown ? <T size={14} color={colors.sub}>{lang === 'en' ? primary.name.en : primary.name[lang]}</T> : null}
        <Button kind="quiet" title={busy ? t('sharing') : t('shareLoc')} onPress={share} disabled={busy} />
        {status ? <T size={14} color={colors.sub}>{status}</T> : null}
      </View>

      {emergencyShown && act.also.length ? (
        <View style={{ marginTop: 28 }}>
          {act.also.map((id) => {
            const h = byId(id);
            return (
              <Pressable key={id} onPress={() => dial(h.number)} style={styles.row} accessibilityRole="button">
                <View style={{ flex: 1 }}>
                  <T size={16} weight="500">{h.name[lang]}</T>
                  {h.note ? <T size={13} color={colors.sub}>{h.note[lang]}</T> : null}
                </View>
                <T size={17} weight="600" color={colors.red}>{h.number}</T>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {alternatives.length > 0 ? (
        <View style={{ marginTop: 28 }}>
          <T size={13} weight="600" color={colors.sub} style={{ marginBottom: 8 }}>{t('other').toUpperCase()}</T>
          {alternatives.map((r) => (
            <View key={r.label} style={styles.rankRow}><T size={15}>{label(r.label)}</T></View>
          ))}
        </View>
      ) : null}

      <Pressable onPress={() => setPicking((v) => !v)} style={{ marginTop: 22, paddingVertical: 8 }}>
        <T size={15} color={colors.sub} style={{ textDecorationLine: 'underline' }}>{t('notRight')}</T>
      </Pressable>
      {picking ? (
        <View style={{ marginTop: 6 }}>
          <T size={13} color={colors.sub} style={{ marginBottom: 6 }}>{t('pickType')}</T>
          {PICKABLE.map((l) => (
            <Pressable key={l} onPress={() => { setManual(l); setPicking(false); }} style={styles.row}>
              <T size={16}>{label(l)}</T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 48 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rankRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
});
