import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';
import { T } from './T';

type Props = { title: string; onPress: () => void; kind?: 'primary' | 'danger' | 'quiet'; disabled?: boolean; sub?: string };

export function Button({ title, onPress, kind = 'primary', disabled, sub }: Props) {
  const bg = kind === 'danger' ? colors.red : kind === 'primary' ? colors.ink : 'transparent';
  const fg = kind === 'quiet' ? colors.ink : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title} ${sub}` : title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, opacity: disabled ? 0.35 : pressed ? 0.85 : 1 },
        kind === 'quiet' && styles.quiet,
      ]}
    >
      <View style={styles.row}>
        <T size={18} weight="600" color={fg}>{title}</T>
        {sub ? <T size={18} weight="700" color={fg} style={{ marginStart: 8 }}>{sub}</T> : null}
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  base: { minHeight: 58, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  quiet: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center' },
});
