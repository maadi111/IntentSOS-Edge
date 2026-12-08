import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { Background } from '../../modules/guard-service';
import { Status } from '../guard/service';
import { useLang } from '../i18n';
import { Contact, GuardSettings } from '../storage';
import { colors, fontFamily, radius } from '../theme';

type Props = {
  settings: GuardSettings; onSettings: (s: GuardSettings) => void;
  status: Status; contacts: Contact[];
  onStart: () => void; onStop: () => void; onTest: () => void;
};

export function Guard({ settings, onSettings, status, contacts, onStart, onStop, onTest }: Props) {
  const { t } = useLang();
  const set = <K extends keyof GuardSettings>(k: K, v: GuardSettings[K]) => onSettings({ ...settings, [k]: v });
  const state = (s: string) => s === 'on' ? t('stOn') : s === 'off' ? t('stOff') : s === 'denied' ? t('stDenied') : s === 'needs-online' ? t('stOnline') : t('stNA');
  const dotColor = (s: string) => s === 'on' ? colors.green : s === 'off' ? colors.sub : colors.red;
  const noContacts = contacts.length === 0;

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <T size={34} weight="700" style={{ letterSpacing: -0.5 }}>{t('guardTitle')}</T>
      <T size={15} color={colors.sub} style={{ marginTop: 6 }}>{t('guardIntro')}</T>

      <View style={[styles.hero, status.running && styles.heroOn]}>
        <T size={20} weight="700" color={status.running ? '#fff' : colors.ink}>{status.running ? t('guardOn') : t('guardOff')}</T>
        <View style={{ height: 14 }} />
        {status.running
          ? <Button kind="quiet" title={t('guardStop')} onPress={onStop} />
          : <Button title={t('guardStart')} onPress={onStart} disabled={noContacts} />}
        {noContacts && !status.running ? <T size={14} color={colors.red} style={{ marginTop: 10 }}>{t('needContacts')}</T> : null}
      </View>

      {status.running ? (
        <View style={styles.card}>
          <Row label={t('sensorMotion')} value={state(status.motion)} color={dotColor(status.motion)} />
          {settings.voice ? <Row label={t('sensorVoice')} value={state(status.voice)} color={dotColor(status.voice)} sep /> : null}
          <Row label={t('sensorPlace')} value={status.place ? t('stOn') : t('stOff')} color={status.place ? colors.green : colors.sub} sep />
          {status.note ? <T size={13} color={colors.sub} style={{ paddingBottom: 12 }}>{status.note}</T> : null}
        </View>
      ) : null}
      <T size={13} color={colors.sub} style={{ marginTop: 10 }}>{status.running && status.background ? t('bgOn') : t('keepOpen')}</T>
      {status.running && status.background && !Background.ignoresBatteryOptimizations() ? (
        <View style={{ marginTop: 10 }}>
          <T size={13} color={colors.sub} style={{ marginBottom: 8 }}>{t('bgBattery')}</T>
          <Button kind="quiet" title={t('bgBatteryBtn')} onPress={() => Background.openBatterySettings()} />
        </View>
      ) : null}

      <T size={13} weight="600" color={colors.sub} style={styles.h}>{t('yourName').toUpperCase()}</T>
      <TextInput value={settings.name} onChangeText={(v) => set('name', v)} placeholder="Hammad" placeholderTextColor="#A5A5A9" style={[styles.field, { fontFamily }]} />

      <T size={13} weight="600" color={colors.sub} style={styles.h}>{t('sens').toUpperCase()}</T>
      <Seg value={settings.sensitivity} onChange={(v) => set('sensitivity', v)} options={[['low', t('low')], ['normal', t('normal')], ['high', t('high')]]} />
      <T size={13} color={colors.sub} style={{ marginTop: 8 }}>{t('sensNote')}</T>

      <T size={13} weight="600" color={colors.sub} style={styles.h}>{t('countdownLen').toUpperCase()}</T>
      <Seg value={String(settings.countdown)} onChange={(v) => set('countdown', Number(v) as 10 | 15 | 30)} options={[['10', '10 s'], ['15', '15 s'], ['30', '30 s']]} />

      <View style={[styles.card, { marginTop: 22 }]}>
        <Toggle label={t('voiceToggle')} value={settings.voice} onChange={(v) => set('voice', v)} />
        <Toggle label={t('onlineSpeech')} note={t('onlineSpeechNote')} value={settings.onlineSpeech} onChange={(v) => set('onlineSpeech', v)} sep />
        <Toggle label={t('autoSend')} note={t('autoSendNote')} value={settings.autoSend} onChange={(v) => set('autoSend', v)} sep />
      </View>

      <View style={{ marginTop: 22 }}>
        <Button kind="quiet" title={t('testAlert')} onPress={onTest} />
      </View>
    </ScrollView>
  );
}

function Row({ label, value, color, sep }: { label: string; value: string; color: string; sep?: boolean }) {
  return (
    <View style={[styles.row, sep && styles.sep]}>
      <T size={16} style={{ flex: 1 }}>{label}</T>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <T size={14} color={colors.sub} style={{ marginStart: 8 }}>{value}</T>
    </View>
  );
}
function Toggle({ label, note, value, onChange, sep }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void; sep?: boolean }) {
  return (
    <View style={[{ paddingVertical: 14 }, sep && styles.sep]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size={16} style={{ flex: 1, paddingEnd: 12 }}>{label}</T>
        <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.green, false: '#D4D1CA' }} accessibilityLabel={label} />
      </View>
      {note ? <T size={13} color={colors.sub} style={{ marginTop: 6 }}>{note}</T> : null}
    </View>
  );
}
function Seg<V extends string>({ value, onChange, options }: { value: V; onChange: (v: V) => void; options: [V, string][] }) {
  return (
    <View style={styles.seg}>
      {options.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: value === v }} style={[styles.segItem, value === v && styles.segOn]}>
          <T size={15} weight={value === v ? '600' : '400'}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 12, paddingBottom: 48 },
  hero: { marginTop: 22, backgroundColor: colors.card, borderRadius: radius.card, padding: 18 },
  heroOn: { backgroundColor: colors.green },
  card: { marginTop: 14, backgroundColor: colors.card, borderRadius: radius.card, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  dot: { width: 9, height: 9, borderRadius: 5 },
  h: { marginTop: 26, marginBottom: 8 },
  field: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 16, height: 52, fontSize: 17, color: colors.ink, outlineStyle: 'none' as never },
  seg: { flexDirection: 'row', backgroundColor: '#E8E5DF', borderRadius: 14, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 },
  segOn: { backgroundColor: colors.card },
});
