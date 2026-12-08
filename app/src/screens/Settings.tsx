import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { T } from '../components/T';
import { LANGS, useLang } from '../i18n';
import { colors, radius } from '../theme';

export function Settings() {
  const { t, lang, setLang } = useLang();
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <T size={34} weight="700" style={{ letterSpacing: -0.5 }}>{t('settings')}</T>
      <T size={13} weight="600" color={colors.sub} style={{ marginTop: 22, marginBottom: 8 }}>{t('language').toUpperCase()}</T>
      <View style={styles.seg}>
        {LANGS.map((l) => (
          <Pressable key={l.id} onPress={() => setLang(l.id)} accessibilityRole="button" accessibilityState={{ selected: lang === l.id }}
            style={[styles.segItem, lang === l.id && styles.segOn]}>
            <T size={15} weight={lang === l.id ? '600' : '400'}>{l.label}</T>
          </Pressable>
        ))}
      </View>
      <T size={13} weight="600" color={colors.sub} style={{ marginTop: 28, marginBottom: 8 }}>{t('about').toUpperCase()}</T>
      <T size={15} color={colors.sub}>{t('aboutBody')}</T>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  seg: { flexDirection: 'row', backgroundColor: '#E8E5DF', borderRadius: 14, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 },
  segOn: { backgroundColor: colors.card },
});
