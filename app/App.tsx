import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { T } from './src/components/T';
import { DEFAULT_EMERGENCY } from './src/data/helplines';
import { LangProvider, useLang } from './src/i18n';
import { dial } from './src/location';
import { Alert } from './src/guard/guard';
import { GuardService, Status } from './src/guard/service';
import { Contacts } from './src/screens/Contacts';
import { Countdown } from './src/screens/Countdown';
import { Guard } from './src/screens/Guard';
import { Helplines } from './src/screens/Helplines';
import { Home } from './src/screens/Home';
import { Result } from './src/screens/Result';
import { Settings } from './src/screens/Settings';
import { Contact, DEFAULT_GUARD, GuardSettings, loadContacts, loadGuard, saveContacts, saveGuard } from './src/storage';
import { colors, radius } from './src/theme';

type Tab = 'home' | 'guard' | 'lines' | 'people' | 'settings';

function Shell() {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>('home');
  const [query, setQuery] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  useEffect(() => { loadContacts().then(setContacts); loadGuard().then(setGs); }, []);
  const updateContacts = (c: Contact[]) => { setContacts(c); saveContacts(c); };

  // protection mode
  const [gs, setGs] = useState<GuardSettings>(DEFAULT_GUARD);
  const [status, setStatus] = useState<Status>({ running: false, motion: 'off', voice: 'off', place: false });
  const [alert, setAlert] = useState<{ a: Alert; test: boolean } | null>(null);
  const svc = useRef<GuardService | null>(null);
  if (!svc.current) svc.current = new GuardService((a) => setAlert((cur) => cur ?? { a, test: false }), setStatus);
  const updateGuard = (s: GuardSettings) => { setGs(s); saveGuard(s); svc.current?.setSensitivity(s.sensitivity); };
  useEffect(() => () => svc.current?.stop(), []);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'home', label: t('tabHome') }, { id: 'guard', label: t('tabGuard') }, { id: 'lines', label: t('tabLines') },
    { id: 'people', label: t('tabPeople') }, { id: 'settings', label: t('tabSettings') },
  ];

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.top}>
        <View>
          <T size={17} weight="700">{t('appName')}</T>
          <T size={12} color={colors.green} weight="500">● {t('offline')}</T>
        </View>
        <Pressable onPress={() => dial(DEFAULT_EMERGENCY)} accessibilityRole="button" accessibilityLabel={`${t('call')} ${DEFAULT_EMERGENCY}`} style={styles.sos}>
          <T size={15} weight="700" color={colors.red}>{t('call')} {DEFAULT_EMERGENCY}</T>
        </Pressable>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'home' && (query === null
          ? <Home onCheck={setQuery} />
          : <Result text={query} contacts={contacts} onBack={() => setQuery(null)} />)}
        {tab === 'guard' && (
          <Guard settings={gs} onSettings={updateGuard} status={status} contacts={contacts}
            onStart={() => void svc.current?.start(gs, { serviceTitle: t('bgNotifTitle'), serviceText: t('bgNotifText'), alertTitle: t('bgAlertTitle'), alertText: t('bgAlertText') })} onStop={() => svc.current?.stop()}
            onTest={() => setAlert({ a: { reason: 'impact', situation: 'medical', evidence: ['test'], t: Date.now() }, test: true })} />
        )}
        {tab === 'lines' && <Helplines />}
        {tab === 'people' && <Contacts contacts={contacts} onChange={updateContacts} />}
        {tab === 'settings' && <Settings />}
      </View>

      <View style={styles.tabs}>
        {tabs.map((x) => (
          <Pressable key={x.id} style={styles.tab} onPress={() => { setTab(x.id); if (x.id === 'home') setQuery(null); }} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }}>
            <T size={13} weight={tab === x.id ? '700' : '400'} color={tab === x.id ? colors.ink : colors.sub}>{x.label}</T>
            <View style={[styles.dot, tab === x.id && { backgroundColor: colors.ink }]} />
          </Pressable>
        ))}
      </View>
      {alert ? (
        <Countdown alert={alert.a} contacts={contacts} settings={gs} test={alert.test} onUnsent={() => svc.current?.nudge(t('bgSendFailTitle'), t('bgSendFailText'))}
          onDone={(how) => { if (!alert.test) svc.current?.resolved(how); setAlert(null); }} />
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LangProvider><Shell /></LangProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  sos: { backgroundColor: colors.redSoft, borderRadius: radius.pill, paddingVertical: 9, paddingHorizontal: 16 },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.bg, paddingTop: 10, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 5, paddingVertical: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'transparent' },
});
