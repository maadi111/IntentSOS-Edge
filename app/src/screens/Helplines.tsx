import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { T } from '../components/T';
import { HELPLINES } from '../data/helplines';
import { useLang } from '../i18n';
import { dial } from '../location';
import { colors, radius } from '../theme';

export function Helplines() {
  const { t, lang } = useLang();
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <T size={34} weight="700" style={{ letterSpacing: -0.5 }}>{t('helplines')}</T>
      <T size={14} color={colors.sub} style={{ marginTop: 6, marginBottom: 18 }}>{t('helplinesNote')}</T>
      <View style={styles.card}>
        {HELPLINES.map((h, i) => (
          <Pressable key={h.id} onPress={() => dial(h.number)} accessibilityRole="button" accessibilityLabel={`${h.name[lang]} ${h.number}`}
            style={[styles.row, i > 0 && styles.sep]}>
            <View style={{ flex: 1, paddingEnd: 12 }}>
              <T size={16} weight="500">{h.name[lang]}</T>
              {h.note ? <T size={13} color={colors.sub}>{h.note[lang]}</T> : null}
            </View>
            <T size={20} weight="600" color={colors.red}>{h.number}</T>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: radius.card, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
