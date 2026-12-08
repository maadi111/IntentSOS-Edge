import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { CHIP_KEYS, useLang } from '../i18n';
import { colors, fontFamily, radius } from '../theme';

export function Home({ onCheck }: { onCheck: (text: string) => void }) {
  const { t, rtl } = useLang();
  const [text, setText] = useState('');
  const go = (v: string) => {
    if (!v.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onCheck(v.trim());
  };
  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <T size={34} weight="700" style={{ letterSpacing: -0.5 }}>{t('prompt')}</T>
      <View style={styles.card}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder={t('placeholder')}
          placeholderTextColor="#A5A5A9"
          accessibilityLabel={t('prompt')}
          style={[styles.input, { fontFamily }, rtl && { textAlign: 'right', writingDirection: 'rtl' }]}
          autoFocus={false}
        />
      </View>
      <Button title={t('check')} onPress={() => go(text)} disabled={!text.trim()} />
      <T size={13} color={colors.sub} style={{ marginTop: 14 }}>{t('hint')}</T>
      <View style={styles.chips}>
        {CHIP_KEYS.map((k) => (
          <Pressable key={k} onPress={() => go(t(k))} style={({ pressed }) => [styles.chip, pressed && { opacity: 0.6 }]}>
            <T size={15} color={colors.ink}>{t(k)}</T>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 12, paddingBottom: 40 },
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 18, marginTop: 18, marginBottom: 16, minHeight: 150 },
  input: { fontSize: 20, minHeight: 110, color: colors.ink, textAlignVertical: 'top', outlineStyle: 'none' as never },
  chips: { marginTop: 26, gap: 10 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingVertical: 11, paddingHorizontal: 16, alignSelf: 'flex-start' },
});
